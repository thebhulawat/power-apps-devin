#!/usr/bin/env bash
# One-time AWS setup for the platform (run by a platform admin, not by the pipeline).
# Creates: the ECS cluster, the roles ECS Express Mode needs, a role GitHub Actions
# assumes through OIDC (no AWS keys stored in GitHub), and the platform's secrets.
# Required env: GITHUB_REPO (owner/name; needs gh signed in, or GITHUB_OIDC_SUB_PREFIX), WORKOS_CLIENT_ID, WORKOS_API_KEY, WORKOS_ORGANIZATION_ID. Safe to re-run.
set -euo pipefail
: "${GITHUB_REPO:?}" "${WORKOS_CLIENT_ID:?}" "${WORKOS_API_KEY:?}" "${WORKOS_ORGANIZATION_ID:?}"
REGION=${AWS_REGION:-us-east-1}
P=internal-tools
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
export AWS_DEFAULT_REGION=$REGION AWS_PAGER=""

role() { # name, trust principal json, managed policy arns...
  local name=$1 trust=$2; shift 2
  aws iam get-role --role-name "$name" >/dev/null 2>&1 ||
    aws iam create-role --role-name "$name" --assume-role-policy-document "$trust" >/dev/null
  for arn in "$@"; do aws iam attach-role-policy --role-name "$name" --policy-arn "$arn"; done
  echo "role $name"
}
trust() { echo "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Service\":\"$1\"},\"Action\":\"sts:AssumeRole\"}]}"; }

aws ecs describe-clusters --clusters $P --query 'clusters[?status==`ACTIVE`].clusterName' --output text | grep -q $P ||
  aws ecs create-cluster --cluster-name $P >/dev/null

role $P-ecs-execution "$(trust ecs-tasks.amazonaws.com)" arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy
aws iam put-role-policy --role-name $P-ecs-execution --policy-name read-platform-secrets --policy-document \
  "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":\"ssm:GetParameters\",\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter/$P/*\"}]}"
role $P-ecs-infrastructure "$(trust ecs.amazonaws.com)" arn:aws:iam::aws:policy/service-role/AmazonECSInfrastructureRoleforExpressGatewayServices

# GitHub Actions -> AWS through OIDC, limited to pushes to main of this repo.
OIDC=arn:aws:iam::$ACCOUNT:oidc-provider/token.actions.githubusercontent.com
aws iam get-open-id-connect-provider --open-id-connect-provider-arn "$OIDC" >/dev/null 2>&1 ||
  aws iam create-open-id-connect-provider --url https://token.actions.githubusercontent.com --client-id-list sts.amazonaws.com >/dev/null
# Newer repositories put owner and repository ids in the token subject
# ("repo:owner@123/name@456:ref:..."), so ask GitHub for the prefix instead of assuming "repo:owner/name".
SUB_PREFIX=${GITHUB_OIDC_SUB_PREFIX:-$(gh api "repos/$GITHUB_REPO/actions/oidc/customization/sub" --jq '.sub_claim_prefix // empty')} ||
  { echo "Could not read the OIDC subject from GitHub. Sign in with gh, or set GITHUB_OIDC_SUB_PREFIX (e.g. repo:$GITHUB_REPO)." >&2; exit 1; }
SUB_PREFIX=${SUB_PREFIX:-repo:$GITHUB_REPO}
GH_TRUST="{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":{\"Federated\":\"$OIDC\"},\"Action\":\"sts:AssumeRoleWithWebIdentity\",\"Condition\":{\"StringEquals\":{\"token.actions.githubusercontent.com:aud\":\"sts.amazonaws.com\",\"token.actions.githubusercontent.com:sub\":\"$SUB_PREFIX:ref:refs/heads/main\"}}}]}"
role $P-github-deploy "$GH_TRUST"
aws iam update-assume-role-policy --role-name $P-github-deploy --policy-document "$GH_TRUST"
aws iam put-role-policy --role-name $P-github-deploy --policy-name deploy --policy-document "{
  \"Version\":\"2012-10-17\",\"Statement\":[
   {\"Effect\":\"Allow\",\"Action\":\"ecr:GetAuthorizationToken\",\"Resource\":\"*\"},
   {\"Effect\":\"Allow\",\"Action\":[\"ecr:DescribeRepositories\",\"ecr:CreateRepository\",\"ecr:BatchCheckLayerAvailability\",\"ecr:InitiateLayerUpload\",\"ecr:UploadLayerPart\",\"ecr:CompleteLayerUpload\",\"ecr:PutImage\",\"ecr:BatchGetImage\",\"ecr:GetDownloadUrlForLayer\"],\"Resource\":\"arn:aws:ecr:$REGION:$ACCOUNT:repository/$P/*\"},
   {\"Effect\":\"Allow\",\"Action\":[\"ecs:CreateExpressGatewayService\",\"ecs:UpdateExpressGatewayService\",\"ecs:DescribeExpressGatewayService\",\"ecs:ListServices\",\"ecs:DescribeServices\",\"ecs:DescribeClusters\",\"ecs:RegisterTaskDefinition\",\"ecs:DescribeTaskDefinition\",\"ecs:CreateService\",\"ecs:UpdateService\",\"ecs:TagResource\"],\"Resource\":\"*\"},
   {\"Effect\":\"Allow\",\"Action\":\"iam:PassRole\",\"Resource\":[\"arn:aws:iam::$ACCOUNT:role/$P-ecs-execution\",\"arn:aws:iam::$ACCOUNT:role/$P-ecs-infrastructure\"]},
   {\"Effect\":\"Allow\",\"Action\":[\"ssm:GetParameter\",\"ssm:GetParametersByPath\",\"ssm:PutParameter\"],\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter/$P/*\"}
  ]}"

# Secrets live in SSM Parameter Store (encrypted). Containers receive them at start; they are never in the repo or in GitHub.
put() { aws ssm put-parameter --name "/$P/$1" --type SecureString --value "$2" --overwrite >/dev/null; echo "secret /$P/$1"; }
keep() { aws ssm get-parameter --name "/$P/$1" >/dev/null 2>&1 || put "$1" "$(openssl rand -base64 32)"; }
put workos-client-id "$WORKOS_CLIENT_ID"
put workos-api-key "$WORKOS_API_KEY"
put workos-organization-id "$WORKOS_ORGANIZATION_ID"
keep workos-cookie-password
keep signing-secret
echo "Done. Set the GitHub repository variable AWS_DEPLOY_ROLE_ARN=arn:aws:iam::$ACCOUNT:role/$P-github-deploy"
