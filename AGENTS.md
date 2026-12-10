# AGENTS.md

Notes REST API on AWS (Lambda, API Gateway, DynamoDB, Cognito), deployed with osls (Serverless Framework fork), plus the AWS CDK v2
app that creates its table, bucket and Cognito pools. Single-service version of the SST notes tutorial backend.

## Layout

- `services/notes/`: the Serverless service (`serverless.yml`, one file per function, `libs/`, `schemas/`, `resources/`, `tests/`, `mocks/`).
- `infrastructure/`: CDK app (`bin/`, `lib/`, `test/`).
- `aws-util-commands/`: helper shell scripts (Cognito sign-up/confirm, SigV4 API call).
- `.github/workflows/`: `ci.yml` (check, audit, dependency review) and `codeql.yml`.
- `docs/adr/`: decision records.

## Commands

- `npm ci`: install (npm, `package-lock.json`).
- `npm run check`: lint, format check, tests, `cdk synth`, `osls package`. All offline, no AWS credentials. This is what CI runs.
- `npm run lint`, `npm run format` (writes), `npm run format:check`, `npm test`, `npm run synth`, `npm run package`.
- `npm run deploy:infra` and `npm run deploy:api` do real AWS deploys: never run them unless asked.

## Conventions

- Every dependency is an exact version. `.npmrc`: `save-exact`, `ignore-scripts`, `engine-strict`, `audit-level=high`, `min-release-age=3`.
- Node >= 22 (`engines`); the Lambda runtime is Node.js 24 on arm64, AWS SDK v3, esbuild (ESM).
- GitHub Actions are pinned by commit SHA with a `# vX.Y.Z` comment.
- Dependabot commits use the `⬆️` prefix; `eslint` and `@eslint/js` are grouped.
- One IAM role per function with only the actions it needs; request bodies are validated by API Gateway schemas and in the handlers.

## Do not

- Do not add `^`/`~` ranges, loosen `.npmrc`, or switch package manager.
- Do not commit secrets or `.env` files. The Stripe key lives in SSM (`/<stage>/notes/stripeSecretKey`), never in the repo.
- Do not add AWS credentials or deploy steps to CI.
- Do not widen IAM permissions or CORS (`CORS_ORIGIN`, `ALLOWED_ORIGINS`) to `*`.
- Do not push to `main`; open a PR.
