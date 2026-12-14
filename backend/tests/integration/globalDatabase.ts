import { Client } from "pg";
import { env } from "../../src/config/env";
import { DbClient } from "../../src/db/dbClient";
import { migrate } from "../../src/db/migrate";

/** Creates the test database if needed, then creates the tables and seed data. */
export async function prepareTestDatabase(): Promise<void> {
  const name = new URL(env.databaseUrl).pathname.slice(1);
  // Tests wipe tables, so refuse to run against anything that is not a test database.
  if (!/^\w+_test$/.test(name))
    throw new Error(`Test database name must end in _test: ${name}`);

  const admin = new URL(env.databaseUrl);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  const existing = await client.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [name],
  );
  if (existing.rowCount === 0) await client.query(`CREATE DATABASE ${name}`);
  await client.end();

  await migrate(DbClient.getInstance());
}

export async function resetData(): Promise<void> {
  const pool = DbClient.getInstance();
  await pool.query(
    "TRUNCATE outbox_events, booking_status_history, bookings RESTART IDENTITY CASCADE",
  );
  await pool.query(`UPDATE ambulances SET status = 'available'`);
}
