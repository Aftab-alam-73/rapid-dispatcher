import { app } from "./app";
import { env } from "./config/env";
import { DbClient } from "./db/dbClient";
import { migrate } from "./db/migrate";
import { OutboxRelay } from "./messaging/outboxRelay";
import { SqsQueue } from "./messaging/sqsQueue";
import { PgOutboxRepository } from "./repositories/outbox.repository";

async function main(): Promise<void> {
  const pool = DbClient.getInstance();
  await migrate(pool);

  // Sends saved booking events to the queue in the background.
  const relay = new OutboxRelay(new PgOutboxRepository(), new SqsQueue());
  relay.start();

  const server = app.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
  });

  const shutdown = async () => {
    relay.stop();
    server.close();
    await pool.end();
    process.exit(0);
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

main().catch((error) => {
  console.error("Failed to start the API", error);
  process.exit(1);
});
