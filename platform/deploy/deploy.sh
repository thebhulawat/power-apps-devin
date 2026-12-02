#!/usr/bin/env bash
# Deploys one service (the platform or an app) to Amazon ECS Express Mode.
# Usage: platform/deploy/deploy.sh <service dir> [--config-only]
# Everything it needs comes from the service's platform.yaml and from the
# platform's parameters in AWS; the app team supplies no infrastructure code.
set -euo pipefail
DIR=${1:?service dir}; MODE=${2:-}
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd)
export AWS_DEFAULT_REGION=${AWS_REGION:-us-east-1} AWS_PAGER=""
REGION=$AWS_DEFAULT_REGION; P=internal-tools
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)

# 1. Read the declaration.
eval "$(node -e '
  import(process.argv[1]).then(({ loadManifest }) => {
    const m = loadManifest(process.argv[2]);
    console.log(`ID=${m.id}; HEALTH=${m.runtime.healthCheckPath}; CPU=${m.runtime.cpu ?? 256}; MEMORY=${m.runtime.memory ?? 512}; DECLARED_SECRETS="${m.secrets.join(" ")}"`);
  })' "$HERE/manifest.mjs" "$ROOT/$DIR")"
WORKSPACE=$(node -p "require('$ROOT/$DIR/package.json').name")
SERVICE=$P-$ID
ARN=arn:aws:ecs:$REGION:$ACCOUNT:service/$P/$SERVICE
param() { aws ssm get-parameter --name "/$P/$1" --with-decryption --query Parameter.Value --output text 2>/dev/null || true; }
put() { aws ssm put-parameter --name "/$P/$1" --type "${3:-String}" --value "$2" --overwrite >/dev/null; }
ssm_arn() { echo "arn:aws:ssm:$REGION:$ACCOUNT:parameter/$P/$1"; }

# 2. Build and push the image (skipped when only configuration changed).
SHA=$(git -C "$ROOT" rev-parse --short HEAD)
if [ "$MODE" != "--config-only" ]; then
  IMAGE=$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/$P/$ID:$SHA
  aws ecr describe-repositories --repository-names "$P/$ID" >/dev/null 2>&1 ||
    aws ecr create-repository --repository-name "$P/$ID" --image-scanning-configuration scanOnPush=true >/dev/null
  aws ecr get-login-password | docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com" >/dev/null
  docker build -q -f "$HERE/Dockerfile" --build-arg SERVICE="$WORKSPACE" --build-arg GIT_SHA="$SHA" -t "$IMAGE" "$ROOT"
  docker push -q "$IMAGE"
  put "images/$ID" "$IMAGE"
fi
IMAGE=$(param "images/$ID")

# 3. Configuration the platform injects. Apps get sign-in and their audit token;
#    they get no other secret unless platform.yaml declares it.
[ -n "$(param workos-organization-id)" ] || { echo "Missing /$P/workos-organization-id: re-run bootstrap-aws.sh with WORKOS_ORGANIZATION_ID set." >&2; exit 1; }
SECRETS='[{"name":"WORKOS_CLIENT_ID","valueFrom":"'$(ssm_arn workos-client-id)'"},
          {"name":"WORKOS_API_KEY","valueFrom":"'$(ssm_arn workos-api-key)'"},
          {"name":"WORKOS_ORGANIZATION_ID","valueFrom":"'$(ssm_arn workos-organization-id)'"},
          {"name":"WORKOS_COOKIE_PASSWORD","valueFrom":"'$(ssm_arn workos-cookie-password)'"}'
if [ "$ID" = platform ]; then
  SECRETS+=',{"name":"PLATFORM_SIGNING_SECRET","valueFrom":"'$(ssm_arn signing-secret)'"}'
else
  TOKEN=$(SECRET=$(param signing-secret) node -e '
    const id = process.argv[1];
    console.log(id + "." + require("crypto").createHmac("sha256", process.env.SECRET).update("app:" + id).digest("base64url"))' "$ID")
  put "app-tokens/$ID" "$TOKEN" SecureString
  SECRETS+=',{"name":"PLATFORM_APP_TOKEN","valueFrom":"'$(ssm_arn "app-tokens/$ID")'"}'
  for s in $DECLARED_SECRETS; do SECRETS+=',{"name":"'$s'","valueFrom":"'$(ssm_arn "apps/$ID/$s")'"}'; done
fi
SECRETS+=']'

container() { # $1 = this service's public URL ("" on first create)
  local urls; urls=$(aws ssm get-parameters-by-path --path "/$P/urls" --query 'Parameters[].[Name,Value]' --output json |
    node -e 'const r = JSON.parse(require("fs").readFileSync(0, "utf8")); console.log(JSON.stringify(Object.fromEntries(r.map(([n, v]) => [n.split("/").pop(), v]))))')
  node -e '
    const [image, secrets, url, platformUrl, appUrls, sha] = process.argv.slice(1);
    const env = { PORT: "3000", GIT_SHA: sha, PUBLIC_URL: url, PLATFORM_URL: platformUrl || url, APP_URLS: appUrls };
    console.log(JSON.stringify({ image, containerPort: 3000, secrets: JSON.parse(secrets),
      environment: Object.entries(env).filter(([, v]) => v).map(([name, value]) => ({ name, value })) }));
  ' "$IMAGE" "$SECRETS" "$1" "$(param urls/platform)" "$urls" "$SHA"
}
endpoint() { aws ecs describe-express-gateway-service --service-arn "$ARN" \
  --query 'service.activeConfigurations[0].ingressPaths[0].endpoint' --output text; }

# 4. Create the service the first time, update it afterwards.
URL=$(param "urls/$ID")
if [ -z "$URL" ]; then
  aws ecs create-express-gateway-service --cluster $P --service-name "$SERVICE" \
    --execution-role-arn "arn:aws:iam::$ACCOUNT:role/$P-ecs-execution" \
    --infrastructure-role-arn "arn:aws:iam::$ACCOUNT:role/$P-ecs-infrastructure" \
    --health-check-path "$HEALTH" --cpu "$CPU" --memory "$MEMORY" \
    --scaling-target minTaskCount=1,maxTaskCount=1,autoScalingMetric=AVERAGE_CPU,autoScalingTargetValue=60 \
    --primary-container "$(container "")" --tags key=app,value="$ID" >/dev/null
  URL=$(endpoint); URL=https://${URL#https://}
  put "urls/$ID" "$URL"
fi
# Sign-in must be allowed to return to this URL. Checked on every deploy so a failed registration is retried.
WK=$(param workos-api-key)
REGISTERED=$(curl -fsS "https://api.workos.com/user_management/redirect_uris?limit=100" -H "authorization: Bearer $WK")
if ! grep -qF "\"$URL/callback\"" <<<"$REGISTERED"; then
  curl -fsS -X POST https://api.workos.com/user_management/redirect_uris -H "authorization: Bearer $WK" \
    -H 'content-type: application/json' -d "{\"uri\":\"$URL/callback\"}" >/dev/null
fi
# Sign-out must be allowed to return to this service's sign-in page.
if ! curl -fsS "https://api.workos.com/user_management/logout_uris?limit=100" -H "authorization: Bearer $WK" | grep -qF "\"$URL/sign-in\""; then
  curl -fsS -X POST https://api.workos.com/user_management/logout_uris -H "authorization: Bearer $WK" \
    -H 'content-type: application/json' -d "{\"uri\":\"$URL/sign-in\"}" >/dev/null
fi
aws ecs update-express-gateway-service --service-arn "$ARN" --health-check-path "$HEALTH" --cpu "$CPU" --memory "$MEMORY" --primary-container "$(container "$URL")" >/dev/null

# 5. Refresh the launcher until it has been told about this app's URL (retried if an earlier deploy stopped half way).
if [ "$ID" != platform ] && [ -n "$(param images/platform)" ] && [ "$(param "listed/$ID")" != "$URL" ]; then
  "$0" platform --config-only
  put "listed/$ID" "$URL"
fi
echo "Deployed $ID -> $URL"
