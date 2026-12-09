import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { CognitoAuthRole } from './CognitoAuthRole.js';
import { exportName } from './config.js';

/** User pool (email sign-up), identity pool (IAM credentials) and the role signed-in users get. */
export class CognitoStack extends cdk.Stack {
  constructor(scope, id, props) {
    const { config, bucketArn, ...stackProps } = props;
    super(scope, id, stackProps);

    const userPool = new cognito.UserPool(this, 'UserPool', {
      selfSignUpEnabled: true,
      autoVerify: { email: true },
      signInAliases: { email: true },
      passwordPolicy: {
        minLength: 12,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      deletionProtection: config.isProd,
      removalPolicy: config.isProd
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
    });

    // Browser app: no client secret.
    const userPoolClient = new cognito.UserPoolClient(this, 'UserPoolClient', {
      userPool,
      generateSecret: false,
      preventUserExistenceErrors: true,
    });

    const identityPool = new cognito.CfnIdentityPool(this, 'IdentityPool', {
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [
        {
          clientId: userPoolClient.userPoolClientId,
          providerName: userPool.userPoolProviderName,
        },
      ],
    });

    const authenticatedRole = new CognitoAuthRole(this, 'CognitoAuthRole', {
      identityPool,
    });

    // Each user may only read, write and delete files under their own `private/<identity id>/` prefix.
    authenticatedRole.role.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
        resources: [
          `${bucketArn}/private/\${cognito-identity.amazonaws.com:sub}/*`,
        ],
      }),
    );

    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
    });
    new cdk.CfnOutput(this, 'IdentityPoolId', { value: identityPool.ref });
    new cdk.CfnOutput(this, 'AuthenticatedRoleName', {
      value: authenticatedRole.role.roleName,
      exportName: exportName(config.stage, 'CognitoAuthRole'),
    });
  }
}
