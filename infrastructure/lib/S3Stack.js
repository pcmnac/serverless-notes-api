import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';

/** The bucket for note attachments, written by the browser with Cognito identity credentials. */
export class S3Stack extends cdk.Stack {
  bucket;

  constructor(scope, id, props) {
    const { config, ...stackProps } = props;
    super(scope, id, stackProps);

    this.bucket = new s3.Bucket(this, 'Uploads', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: config.isProd,
      // Direct browser access, only from the configured origins (never `*`).
      cors: [
        {
          maxAge: 3000,
          allowedOrigins: config.allowedOrigins,
          allowedHeaders: ['*'],
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
            s3.HttpMethods.DELETE,
            s3.HttpMethods.HEAD,
          ],
          exposedHeaders: ['ETag'],
        },
      ],
      lifecycleRules: [
        { abortIncompleteMultipartUploadAfter: cdk.Duration.days(7) },
      ],
      removalPolicy: config.isProd
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: !config.isProd,
    });

    new cdk.CfnOutput(this, 'AttachmentsBucketName', {
      value: this.bucket.bucketName,
    });
  }
}
