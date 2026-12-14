import type { Queryable } from "../db/dbClient";
import type { BookingEvent } from "../types/bookings.types";
import type { IOutboxRepository } from "./interfaces/outbox.repository.interface";

export class PgOutboxRepository implements IOutboxRepository {
  async add(event: BookingEvent, client: Queryable): Promise<void> {
    await client.query("INSERT INTO outbox_events (payload) VALUES ($1)", [
      JSON.stringify(event),
    ]);
  }

  async lockNextUnpublished(
    client: Queryable,
  ): Promise<{ id: number; event: BookingEvent } | null> {
    const { rows } = await client.query<{ id: number; payload: BookingEvent }>(
      `SELECT id, payload FROM outbox_events
       WHERE published_at IS NULL
       ORDER BY id
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
    );
    return rows[0] ? { id: rows[0].id, event: rows[0].payload } : null;
  }

  async markPublished(id: number, client: Queryable): Promise<void> {
    await client.query(
      "UPDATE outbox_events SET published_at = now() WHERE id = $1",
      [id],
    );
  }
}
