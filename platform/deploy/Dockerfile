# One Dockerfile for every service. The pipeline builds it once per service:
#   docker build -f platform/deploy/Dockerfile --build-arg SERVICE=refunds-app .
FROM public.ecr.aws/docker/library/node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY package.json package-lock.json ./
COPY platform/package.json platform/
COPY platform/sdk/package.json platform/sdk/
COPY apps/refunds/package.json apps/refunds/
RUN npm ci --ignore-scripts
COPY . .
ARG SERVICE
ARG GIT_SHA=dev
ENV SERVICE=$SERVICE GIT_SHA=$GIT_SHA NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
# Prototype: the seeded SQLite database is baked into the image (declared as data.database: sqlite).
RUN npm run setup && npm run build -w $SERVICE
RUN chown -R node:node /repo
USER node
EXPOSE 3000
CMD ["sh", "-c", "npm run start -w $SERVICE"]
