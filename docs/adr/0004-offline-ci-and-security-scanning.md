# 0004. Offline CI and security scanning

- Status: Accepted
- Date: 2026-12-09

## Context

The repo deploys to AWS and uses Stripe, but a public repo should not hold cloud credentials, and checks should be reproducible by anyone.

## Decision

- `ci.yml` runs on push to `main` and on pull requests: Node 24, `npm ci`, `npm run check`, `npm audit`. `check` is
  lint, format check, tests, `cdk synth` and `osls package`, all offline. A `dependency-review` job runs on pull requests.
- No deploy job and no AWS credentials in CI; `deploy:infra` and `deploy:api` are manual.
- `codeql.yml`: CodeQL on push to `main`, pull requests and weekly.
- Every GitHub Action is pinned by commit SHA with a `# vX.Y.Z` comment, with `contents: read` permissions.

## Consequences

- CI proves that the stacks synthesize and the service packages, not that a deploy works.
- Action upgrades arrive as Dependabot PRs.
