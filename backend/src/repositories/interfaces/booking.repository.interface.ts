import type { Queryable } from "../../db/dbClient";
import type {
  Booking,
  BookingFilter,
  BookingStatus,
  DailySummary,
  NewBooking,
  StatusChange,
} from "../../types/bookings.types";

/**
 * Methods that change data need the transaction `client`.
 * Read-only methods take an optional one and use the pool when it is left out.
 */
export interface IBookingRepository {
  create(booking: NewBooking, client: Queryable): Promise<number>;
  /** Locks the row until the transaction ends. */
  findByIdForUpdate(id: number, client: Queryable): Promise<Booking | null>;
  assignAmbulance(
    id: number,
    ambulanceId: number,
    etaMinutes: number,
    client: Queryable,
  ): Promise<void>;
  updateStatus(
    id: number,
    status: BookingStatus,
    client: Queryable,
  ): Promise<void>;
  addStatusChange(
    id: number,
    status: BookingStatus,
    client: Queryable,
  ): Promise<void>;

  findById(id: number, client?: Queryable): Promise<Booking | null>;
  list(filter: BookingFilter): Promise<{ items: Booking[]; total: number }>;
  findStatusHistory(id: number): Promise<StatusChange[]>;
  dailySummary(date: string, timeZone: string): Promise<DailySummary>;
}
