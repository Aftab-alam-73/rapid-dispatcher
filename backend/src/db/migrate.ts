import type { Pool } from "pg";
import { SCHEMA_SQL } from "./schema";
import { seedAmbulances } from "./seed";

export async function migrate(pool: Pool): Promise<void> {
  await pool.query(SCHEMA_SQL);
  await seedAmbulances(pool);
}
