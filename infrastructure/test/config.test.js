import { describe, expect, it } from 'vitest';
import { exportName, readConfig } from '../lib/config.js';

describe('readConfig', () => {
  it('defaults to the dev stage and the local dev origin', () => {
    expect(readConfig({ env: {} })).toEqual({
      stage: 'dev',
      isProd: false,
      allowedOrigins: ['http://localhost:5173'],
    });
  });

  it('prefers CDK context over the environment', () => {
    const config = readConfig({
      context: { stage: 'prod' },
      env: {
        STAGE: 'dev',
        ALLOWED_ORIGINS: 'https://a.example, https://b.example',
      },
    });
    expect(config.stage).toBe('prod');
    expect(config.isProd).toBe(true);
    expect(config.allowedOrigins).toEqual([
      'https://a.example',
      'https://b.example',
    ]);
  });

  it('rejects a wildcard origin and a bad stage', () => {
    expect(() => readConfig({ env: { ALLOWED_ORIGINS: '*' } })).toThrow(
      /Invalid origin/,
    );
    expect(() =>
      readConfig({ env: { ALLOWED_ORIGINS: 'https://a.example/path' } }),
    ).toThrow(/Invalid origin/);
    expect(() => readConfig({ env: { STAGE: 'Prod!' } })).toThrow(
      /Invalid stage/,
    );
  });
});

describe('exportName', () => {
  it('matches the names the API repo imports', () => {
    expect(exportName('dev', 'TableName')).toBe('dev-notes-infra-TableName');
  });
});
