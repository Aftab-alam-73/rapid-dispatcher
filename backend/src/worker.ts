import { env } from "./config/env";
import { SqsQueue } from "./messaging/sqsQueue";
import { createSmsHandler } from "./notifications/smsNotifier";

// The notification worker: a separate process that only needs the queue, not the database.
const queue = new SqsQueue();
const sendSms = createSmsHandler();
let running = true;

const stop = () => {
  running = false; // the loop ends after the current 5 second wait
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);

async function main(): Promise<void> {
  console.log(`Notification worker listening on ${env.sqs.queueUrl}`);

  while (running) {
    try {
      for (const message of await queue.receive()) {
        try {
          await sendSms(JSON.parse(message.body));
          // Delete only after success. A failed message comes back and,
          // after 3 failures, moves to the dead-letter queue.
          await queue.delete(message.receiptHandle);
        } catch (error) {
          console.error("Could not process message", error);
        }
      }
    } catch (error) {
      console.error("Could not read from the queue, retrying", error);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  process.exit(0);
}

void main();
