import type { Pool } from "pg";
import type { Queryable } from "../db/dbClient";
import type { Ambulance, AmbulanceRow } from "../types/ambulance.types";
import type { IAmbulanceRepository } from "./interfaces/ambulance.repository.interface";

function toAmbulance(row: AmbulanceRow): Ambulance {
  return {
    id: row.id,
    vehicleNumber: row.vehicle_number,
    type: row.type,
    location: { latitude: row.latitude, longitude: row.longitude },
    status: row.status,
  };
}

export class PgAmbulanceRepository implements IAmbulanceRepository {
  constructor(private readonly pool: Pool) {}

  async list(): Promise<Ambulance[]> {
    const { rows } = await this.pool.query<AmbulanceRow>(
      "SELECT * FROM ambulances ORDER BY id",
    );
    return rows.map(toAmbulance);
  }

  async findAvailable(client: Queryable): Promise<Ambulance[]> {
    const { rows } = await client.query<AmbulanceRow>(
      `SELECT * FROM ambulances WHERE status = 'available'`,
    );
    return rows.map(toAmbulance);
  }

  async claim(id: number, client: Queryable): Promise<boolean> {
    // SKIP LOCKED: if another transaction is claiming this row, don't wait, try the next one.
    const { rowCount } = await client.query(
      `UPDATE ambulances SET status = 'busy'
       WHERE id = (
         SELECT id FROM ambulances
         WHERE id = $1 AND status = 'available'
         FOR UPDATE SKIP LOCKED
       )`,
      [id],
    );
    return rowCount === 1;
  }

  async release(id: number, client: Queryable): Promise<void> {
    await client.query(
      `UPDATE ambulances SET status = 'available' WHERE id = $1`,
      [id],
    );
  }
}
