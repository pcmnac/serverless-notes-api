/** Name of the app; stack names and CloudFormation exports are prefixed with `<stage>-<APP_NAME>`. */
export const APP_NAME = 'notes-infra';

const DEFAULT_ORIGINS = ['http://localhost:5173'];

/**
 * Reads the deployment settings from CDK context (`-c stage=prod`) or from the environment.
 * Nothing here is a secret.
 */
export function readConfig({ context = {}, env = process.env } = {}) {
  const stage = String(context.stage ?? env.STAGE ?? 'dev');
  if (!/^[a-z][a-z0-9-]{0,19}$/.test(stage)) {
    throw new Error(
      `Invalid stage "${stage}": use 1 to 20 lowercase letters, digits or dashes, starting with a letter.`,
    );
  }

  const rawOrigins = context.allowedOrigins ?? env.ALLOWED_ORIGINS;
  const allowedOrigins = rawOrigins
    ? String(rawOrigins)
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : DEFAULT_ORIGINS;
  for (const origin of allowedOrigins) {
    if (origin === '*' || !/^https?:\/\/[^/*\s]+$/.test(origin)) {
      throw new Error(
        `Invalid origin "${origin}": use explicit origins such as https://app.example.com (no wildcard, no path).`,
      );
    }
  }

  return { stage, isProd: stage === 'prod', allowedOrigins };
}

/** Export names are `<stage>-<APP_NAME>-<name>`: the API repo imports them with `!ImportValue`. */
export function exportName(stage, name) {
  return `${stage}-${APP_NAME}-${name}`;
}
