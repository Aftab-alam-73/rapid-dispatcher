import type { BookingEvent } from "../types/bookings.types";

/** Anything that can send a booking event to a queue. */
export interface EventPublisher {
  publish(event: BookingEvent): Promise<void>;
}
