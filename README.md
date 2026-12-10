# serverless-notes-api

A notes REST API on AWS, built from the [Serverless Stack](https://sst.dev) (SST) notes tutorial: Lambda functions behind API Gateway, notes in DynamoDB, users from Cognito, deployed with the Serverless Framework. The repo also holds the AWS CDK app that creates the table, the uploads bucket and the Cognito pools it needs.

This is the single-service version of the API. The extended, multi-service version is [`serverless-stack-demo-ext-api`](https://github.com/pcmnac/serverless-stack-demo-ext-api) with its [`-resources`](https://github.com/pcmnac/serverless-stack-demo-ext-resources) infrastructure repo; the React client is [`serverless-notes-client`](https://github.com/pcmnac/serverless-notes-client).

## What it does

All routes require signed-in AWS credentials (API Gateway `aws_iam` authorization, credentials come from the Cognito identity pool). A user only ever sees their own notes: the partition key is the caller's Cognito identity id.

| Route                | Function  | Does                                                                                             |
| -------------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `POST /notes`        | `create`  | Creates a note (`content`, optional `attachment` = S3 file name).                                |
| `GET /notes`         | `list`    | Lists the caller's notes.                                                                        |
| `GET /notes/{id}`    | `get`     | Returns one note (404 if missing).                                                               |
| `PUT /notes/{id}`    | `update`  | Changes `content` / `attachment` of an existing note (404 if missing).                           |
| `DELETE /notes/{id}` | `delete`  | Deletes a note.                                                                                  |
| `POST /billing`      | `billing` | Charges the caller through Stripe for `storage` units (tiered price, see `libs/billing-lib.js`). |

Request bodies are validated twice: by API Gateway with JSON schemas (`services/notes/schemas/`) and again in the handlers. Errors are `{ "error": "..." }`; unexpected failures are logged (JSON lines) and answered with a generic 500.

## Requirements

- Node.js 22 or newer and npm 11.
- To deploy only: an AWS account and credentials in your environment. `npm run check` needs none.

## Install

```bash
npm ci
```

## Usage

1. Deploy the infrastructure (table, bucket, Cognito), see [Infrastructure](#infrastructure).
2. Store your Stripe secret key as an SSM SecureString (it is never in this repo):
   `aws ssm put-parameter --name /dev/notes/stripeSecretKey --type SecureString --value <sk_test_...>`
3. Configure and deploy the API:

```bash
cp services/notes/.env.example services/notes/.env   # set CORS_ORIGIN to your client's origin
cd services/notes
npx osls deploy --stage dev
```

`aws-util-commands/` has helpers to sign up and confirm a Cognito user and to call the API with SigV4 (`test-api.sh`); `services/notes/mocks/` has sample events.

### Serverless Framework: osls

Serverless Framework v4 needs a login (and a licence for larger organizations), which does not fit an open demo and cannot run in CI without credentials. This repo uses [**osls**](https://github.com/oss-serverless/osls) (Open Serverless, MIT), the maintained community fork that continues the v3 line: same `serverless.yml`, no login. If you prefer the official v4, swap the dev dependency and adapt `frameworkVersion`.

### Infrastructure

`infrastructure/` is an AWS CDK v2 app (it replaces the SST v0 / CDK v1 version). Stacks `<stage>-notes-infra-dynamodb|s3|cognito`; the API imports their exports (`TableName`, `TableArn`, `CognitoAuthRole`).

```bash
npm run synth                                   # templates into cdk.out/, no AWS access
ALLOWED_ORIGINS=https://notes.example npm run deploy:infra -- -c stage=prod
```

Settings (`STAGE`, `ALLOWED_ORIGINS`, region) are in `infrastructure/.env.example`. The `prod` stage turns on DynamoDB deletion protection and point-in-time recovery, Cognito deletion protection, S3 versioning and `RETAIN` for stateful resources. The stack outputs (`UserPoolId`, `UserPoolClientId`, `IdentityPoolId`, `AttachmentsBucketName`) are what the client needs.

## Scripts

| Script                                | What it does                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm test`                            | Vitest: handlers with mocked AWS SDK v3 clients (`aws-sdk-client-mock`), and the CDK templates. |
| `npm run lint`                        | ESLint (flat config).                                                                           |
| `npm run format`                      | Prettier, writing changes (`format:check` only checks).                                         |
| `npm run synth`                       | `cdk synth`, offline.                                                                           |
| `npm run package`                     | `osls package`: bundles with esbuild and builds the CloudFormation template, offline.           |
| `npm run check`                       | All of the above (what CI runs).                                                                |
| `npm run deploy:infra` / `deploy:api` | Real deploys: need AWS credentials; never run by CI.                                            |

## Project layout

- `services/notes/`: the Serverless service. One file per function, `libs/` (response wrapper, DynamoDB document client, Stripe key from SSM, logger, errors), `schemas/` (request JSON schemas), `resources/` (one IAM role per function with only the actions it needs, API Gateway error responses with CORS, the policy that lets signed-in users invoke the API), `tests/`, `mocks/`.
- `infrastructure/`: the CDK app (`bin/`, `lib/`, `test/`).
- Runtime: Node.js 24 on arm64, AWS SDK v3, esbuild (ESM), 14 days of log retention (90 in prod), CORS limited to `CORS_ORIGIN`.

## Supply-chain protections

- **No dependency install scripts.** `ignore-scripts=true` in `.npmrc`; nothing here needs one.
- **Exact versions, no ranges.** `save-exact=true`; every dependency entry is exact and `package-lock.json` is committed. CI installs with `npm ci`.
- **3-day quarantine.** `min-release-age=3` in `.npmrc`: npm refuses versions published less than 3 days ago.
- **Engines enforced.** `engine-strict=true` with `"engines": {"node": ">=22.0.0"}`; `packageManager` pins npm.
- **GitHub Actions pinned by SHA** (`uses: owner/repo@<sha> # vX.Y.Z`), `contents: read` permissions, CodeQL and dependency review on pull requests. No deploy job and no AWS credentials in CI.
- **Dependabot** (`.github/dependabot.yml`) bumps everything weekly with a 3-day cooldown.
- `npm audit` runs in CI and fails on high or critical advisories (`audit-level=high`).

## Documentation

[AGENTS.md](./AGENTS.md) (notes for coding agents), [docs/adr](./docs/adr/README.md) (decision records) and [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

MIT, see [LICENSE](./LICENSE). The code derives from the Serverless Stack tutorial and the `serverless-nodejs-starter` by Anomaly Innovations, whose copyright notice is kept; the modifications are by Paulo César Coutinho.
