import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { exportName } from './config.js';

/** The notes table: partition key `userId` (Cognito identity id), sort key `noteId`. */
export class DynamoDBStack extends cdk.Stack {
  table;

  constructor(scope, id, props) {
    const { config, ...stackProps } = props;
    super(scope, id, stackProps);

    this.table = new dynamodb.Table(this, 'Table', {
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'noteId', type: dynamodb.AttributeType.STRING },
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      // Production safeguards: point-in-time recovery, deletion protection, and the data survives a stack delete.
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: config.isProd,
      },
      deletionProtection: config.isProd,
      removalPolicy: config.isProd
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: this.table.tableName,
      exportName: exportName(config.stage, 'TableName'),
    });
    new cdk.CfnOutput(this, 'TableArn', {
      value: this.table.tableArn,
      exportName: exportName(config.stage, 'TableArn'),
    });
  }
}
