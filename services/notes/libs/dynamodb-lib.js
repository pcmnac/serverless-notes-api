import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export default {
  get: (params) => client.send(new GetCommand(params)),
  put: (params) => client.send(new PutCommand(params)),
  query: (params) => client.send(new QueryCommand(params)),
  update: (params) => client.send(new UpdateCommand(params)),
  delete: (params) => client.send(new DeleteCommand(params)),
};
