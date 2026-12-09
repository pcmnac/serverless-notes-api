#!/usr/bin/env bash
# Calls the deployed API with a Cognito user's credentials (aws-api-gateway-cli-test signs the request with SigV4).
# Fill the variables below from the CDK stack outputs and the Serverless deploy output; do not commit real values.
set -euo pipefail

: "${NOTES_USERNAME:?e-mail of a confirmed user}"
: "${NOTES_PASSWORD:?password of that user}"
: "${USER_POOL_ID:?UserPoolId output}"
: "${APP_CLIENT_ID:?UserPoolClientId output}"
: "${IDENTITY_POOL_ID:?IdentityPoolId output}"
: "${INVOKE_URL:?API URL including the stage, e.g. https://<id>.execute-api.us-east-1.amazonaws.com/dev}"
REGION="${AWS_REGION:-us-east-1}"

npx --yes aws-api-gateway-cli-test@1.3.2 \
  --username="$NOTES_USERNAME" \
  --password="$NOTES_PASSWORD" \
  --user-pool-id="$USER_POOL_ID" \
  --app-client-id="$APP_CLIENT_ID" \
  --cognito-region="$REGION" \
  --identity-pool-id="$IDENTITY_POOL_ID" \
  --invoke-url="$INVOKE_URL" \
  --api-gateway-region="$REGION" \
  --path-template='/notes' \
  --method='POST' \
  --body='{"content":"hello world","attachment":"hello.jpg"}'
