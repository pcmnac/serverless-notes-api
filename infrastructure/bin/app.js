#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { addStacks } from '../lib/index.js';
import { readConfig } from '../lib/config.js';

const app = new cdk.App();
addStacks(
  app,
  readConfig({
    context: {
      stage: app.node.tryGetContext('stage'),
      allowedOrigins: app.node.tryGetContext('allowedOrigins'),
    },
  }),
);
