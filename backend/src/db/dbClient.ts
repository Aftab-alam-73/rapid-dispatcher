import { Pool, type PoolClient } from "pg";
import { env } from "../config/env";

/** Either the shared pool, or one client that is inside a transaction. */
export type Queryable = Pool | PoolClient;

export class DbClient {
  private static pool: Pool | null = null;

  /** One shared pool for the whole app. */
  static getInstance(): Pool {
    if (!DbClient.pool) {
      DbClient.pool = new Pool({ connectionString: env.databaseUrl });
      // Without this listener, a dropped idle connection would crash the process.
      DbClient.pool.on("error", (error) =>
        console.error("Database connection error", error),
      );
    }
    return DbClient.pool;
  }

  /**
   * Runs `work` as one transaction: everything inside succeeds together,
   * or is undone together. Pass the `client` to each repository call that
   * must be part of the transaction.
   */
  static async withTransaction<T>(
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await DbClient.getInstance().connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
