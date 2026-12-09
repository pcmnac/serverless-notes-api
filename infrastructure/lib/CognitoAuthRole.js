import { Construct } from 'constructs';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as cognito from 'aws-cdk-lib/aws-cognito';

/** IAM role assumed by signed-in users through the identity pool. */
export class CognitoAuthRole extends Construct {
  role;

  constructor(scope, id, props) {
    super(scope, id);

    const { identityPool } = props;

    this.role = new iam.Role(this, 'cognitoDefaultAuthenticatedRole', {
      assumedBy: new iam.FederatedPrincipal(
        'cognito-identity.amazonaws.com',
        {
          StringEquals: {
            'cognito-identity.amazonaws.com:aud': identityPool.ref,
          },
          'ForAnyValue:StringLike': {
            'cognito-identity.amazonaws.com:amr': 'authenticated',
          },
        },
        'sts:AssumeRoleWithWebIdentity',
      ),
    });

    new cognito.CfnIdentityPoolRoleAttachment(
      this,
      'identityPoolRoleAttachment',
      {
        identityPoolId: identityPool.ref,
        roles: { authenticated: this.role.roleArn },
      },
    );
  }
}
