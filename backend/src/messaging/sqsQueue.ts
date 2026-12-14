import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";
import { env } from "../config/env";
import type { BookingEvent } from "../types/bookings.types";
import type { EventPublisher } from "./queue";

const client = new SQSClient({
  region: env.sqs.region,
  // A local SQS emulator needs its own endpoint and accepts any credentials.
  // With SQS_ENDPOINT unset, the client talks to real AWS.
  ...(env.sqs.endpoint
    ? {
        endpoint: env.sqs.endpoint,
        credentials: { accessKeyId: "local", secretAccessKey: "local" },
      }
    : {}),
});

const QueueUrl = env.sqs.queueUrl;

/** The three things we do with SQS: send, receive, delete. */
export class SqsQueue implements EventPublisher {
  /** Used by the API (through the outbox relay). */
  async publish(event: BookingEvent): Promise<void> {
    await client.send(
      new SendMessageCommand({ QueueUrl, MessageBody: JSON.stringify(event) }),
    );
  }

  /** Used by the worker. Waits up to 5 seconds for messages (long polling). */
  async receive(): Promise<{ receiptHandle: string; body: string }[]> {
    const { Messages = [] } = await client.send(
      new ReceiveMessageCommand({
        QueueUrl,
        MaxNumberOfMessages: 10,
        WaitTimeSeconds: 5,
      }),
    );
    return Messages.map((message) => ({
      receiptHandle: message.ReceiptHandle ?? "",
      body: message.Body ?? "",
    }));
  }

  /** Tells SQS the message was handled. Otherwise it is delivered again later. */
  async delete(receiptHandle: string): Promise<void> {
    await client.send(
      new DeleteMessageCommand({ QueueUrl, ReceiptHandle: receiptHandle }),
    );
  }
}
