import { S3Stack } from './S3Stack.js';
import { CognitoStack } from './CognitoStack.js';
import { DynamoDBStack } from './DynamoDBStack.js';
import { APP_NAME } from './config.js';

/** Adds the stacks to a CDK app. Stack names are `<stage>-notes-infra-<id>`, as the SST version had. */
export function addStacks(app, config) {
  const name = (id) => `${config.stage}-${APP_NAME}-${id}`;
  const tags = { app: APP_NAME, stage: config.stage };
  const common = { config, tags };

  new DynamoDBStack(app, 'dynamodb', {
    ...common,
    stackName: name('dynamodb'),
  });
  const s3 = new S3Stack(app, 's3', { ...common, stackName: name('s3') });
  new CognitoStack(app, 'cognito', {
    ...common,
    stackName: name('cognito'),
    bucketArn: s3.bucket.bucketArn,
  });
}
