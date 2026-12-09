'use strict';

/**
 * One IAM role per function, each with only the actions it needs (least privilege).
 * Referenced from serverless.yml as `${file(resources/iam-roles.cjs):roles}`; a function points at its role with `role: <Name>LambdaRole`.
 *
 * `access` is a map: function name -> statements (without the log permissions, added here).
 */
module.exports.roles = async ({ resolveVariable }) => {
  const service = await resolveVariable('self:service');
  const stage = await resolveVariable('sls:stage');
  const table = { 'Fn::ImportValue': `${stage}-notes-infra-TableArn` };
  const stripeParam = `arn:\${AWS::Partition}:ssm:\${AWS::Region}:\${AWS::AccountId}:parameter/${stage}/notes/stripeSecretKey`;

  const access = {
    create: [
      { Effect: 'Allow', Action: ['dynamodb:PutItem'], Resource: [table] },
    ],
    get: [{ Effect: 'Allow', Action: ['dynamodb:GetItem'], Resource: [table] }],
    list: [{ Effect: 'Allow', Action: ['dynamodb:Query'], Resource: [table] }],
    update: [
      { Effect: 'Allow', Action: ['dynamodb:UpdateItem'], Resource: [table] },
    ],
    delete: [
      { Effect: 'Allow', Action: ['dynamodb:DeleteItem'], Resource: [table] },
    ],
    billing: [
      {
        Effect: 'Allow',
        Action: ['ssm:GetParameter'],
        Resource: [{ 'Fn::Sub': stripeParam }],
      },
    ],
  };

  const resources = {};
  for (const [name, statements] of Object.entries(access)) {
    const logGroup = `arn:\${AWS::Partition}:logs:\${AWS::Region}:\${AWS::AccountId}:log-group:/aws/lambda/${service}-${stage}-${name}`;
    resources[`${name[0].toUpperCase()}${name.slice(1)}LambdaRole`] = {
      Type: 'AWS::IAM::Role',
      Properties: {
        AssumeRolePolicyDocument: {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { Service: 'lambda.amazonaws.com' },
              Action: 'sts:AssumeRole',
            },
          ],
        },
        Policies: [
          {
            PolicyName: `${service}-${stage}-${name}`,
            PolicyDocument: {
              Version: '2012-10-17',
              Statement: [
                {
                  Effect: 'Allow',
                  Action: ['logs:CreateLogStream', 'logs:PutLogEvents'],
                  Resource: [{ 'Fn::Sub': `${logGroup}:*` }],
                },
                ...statements,
              ],
            },
          },
        ],
      },
    };
  }
  return { Resources: resources };
};
