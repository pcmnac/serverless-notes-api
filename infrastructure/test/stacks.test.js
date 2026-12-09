import { describe, expect, it } from 'vitest';
import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { addStacks } from '../lib/index.js';
import { readConfig } from '../lib/config.js';

function synth(env) {
  const app = new cdk.App();
  addStacks(app, readConfig({ env }));
  return (id) => Template.fromStack(app.node.findChild(id));
}

describe('dynamodb stack', () => {
  it('is on-demand, encrypted, with the notes key schema', () => {
    const template = synth({})('dynamodb');
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST',
      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'noteId', KeyType: 'RANGE' },
      ],
      SSESpecification: { SSEEnabled: true },
      DeletionProtectionEnabled: false,
    });
  });

  it('turns on recovery and deletion protection in prod, and retains the table', () => {
    const template = synth({ STAGE: 'prod' })('dynamodb');
    template.hasResource('AWS::DynamoDB::Table', {
      Properties: {
        DeletionProtectionEnabled: true,
        PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
      },
      DeletionPolicy: 'Retain',
    });
  });

  it('exports the names the API repo imports', () => {
    const template = synth({})('dynamodb');
    const outputs = template.findOutputs('*');
    const names = Object.values(outputs).map((o) => o.Export?.Name);
    expect(names).toContain('dev-notes-infra-TableName');
    expect(names).toContain('dev-notes-infra-TableArn');
  });
});

describe('s3 stack', () => {
  it('blocks public access, enforces TLS and limits CORS to the configured origins', () => {
    const template = synth({ ALLOWED_ORIGINS: 'https://app.example' })('s3');
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      CorsConfiguration: {
        CorsRules: [
          Match.objectLike({ AllowedOrigins: ['https://app.example'] }),
        ],
      },
    });
    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Deny',
            Condition: { Bool: { 'aws:SecureTransport': 'false' } },
          }),
        ]),
      },
    });
  });
});

describe('cognito stack', () => {
  it('has a public client without a secret and no unauthenticated identities', () => {
    const template = synth({})('cognito');
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      GenerateSecret: false,
    });
    template.hasResourceProperties('AWS::Cognito::IdentityPool', {
      AllowUnauthenticatedIdentities: false,
    });
  });

  it('lets users touch only their own S3 prefix', () => {
    const template = synth({})('cognito');
    const policies = template.findResources('AWS::IAM::Policy');
    const statements = Object.values(policies).flatMap(
      (p) => p.Properties.PolicyDocument.Statement,
    );
    expect(statements).toHaveLength(1);
    expect(statements[0].Action).toEqual([
      's3:GetObject',
      's3:PutObject',
      's3:DeleteObject',
    ]);
    expect(JSON.stringify(statements[0].Resource)).toContain(
      '${cognito-identity.amazonaws.com:sub}',
    );
  });

  it('protects the user pool in prod', () => {
    synth({ STAGE: 'prod' })('cognito').hasResource('AWS::Cognito::UserPool', {
      Properties: { DeletionProtection: 'ACTIVE' },
      DeletionPolicy: 'Retain',
    });
  });
});
