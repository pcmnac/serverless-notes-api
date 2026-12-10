# 0003. Node 24, AWS SDK v3, esbuild and CDK v2

- Status: Accepted
- Date: 2026-12-09

## Context

The service ran on Node.js 12 with aws-sdk v2 and `serverless-bundle` (Webpack), and the infrastructure used SST v0 on
CDK v1. All of these are end-of-life or unmaintained.

## Decision

- Lambda runtime Node.js 24 on arm64, AWS SDK v3 (modular clients), esbuild with ESM output; `crypto.randomUUID()` replaces `uuid`.
- Infrastructure ported to AWS CDK v2 (stack and export names unchanged) with encryption, TLS-only private S3,
  and prod safeguards (point-in-time recovery, deletion protection, retained stateful resources).
- One least-privilege IAM role per function; the Stripe secret is read from SSM Parameter Store instead of an environment variable.
- Handlers validate input and return 400/403/404 for caller errors and a generic 500 otherwise.
- Tests: Vitest with `aws-sdk-client-mock` for handlers and template assertions for the CDK stacks.

## Consequences

- Behavior changed for clients: new status codes, CORS limited to `CORS_ORIGIN`, env var `TABLE_NAME`, UUID v4 ids.
- Re-deploying over an old SST/CDK v1 deployment may replace resources; run `cdk diff` first.
- The Stripe parameter must exist in SSM before deploying the API.
