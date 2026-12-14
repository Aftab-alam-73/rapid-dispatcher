import type { Queryable } from "../../db/dbClient";
import type { BookingEvent } from "../../types/bookings.types";

export interface IOutboxRepository {
  add(event: BookingEvent, client: Queryable): Promise<void>;
  /** Locks the oldest unsent event, skipping ones another process is already sending. */
  lockNextUnpublished(
    client: Queryable,
  ): Promise<{ id: number; event: BookingEvent } | null>;
  markPublished(id: number, client: Queryable): Promise<void>;
}
