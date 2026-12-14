import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { DbClient } from "../db/dbClient";
import type { AssignmentStrategy } from "../domain/assignmentStrategy";
import { estimateEtaMinutes } from "../domain/geo";
import type { IAmbulanceRepository } from "../repositories/interfaces/ambulance.repository.interface";
import type { IBookingRepository } from "../repositories/interfaces/booking.repository.interface";
import type { IOutboxRepository } from "../repositories/interfaces/outbox.repository.interface";
import type { Ambulance } from "../types/ambulance.types";
import type {
  Booking,
  BookingDetails,
  BookingEvent,
  BookingEventType,
  BookingFilter,
  BookingStatus,
  DailySummary,
  NewBooking,
} from "../types/bookings.types";
import { assertTransition, releasesAmbulance } from "../utils/booking.utils";
import { ConflictError, NotFoundError } from "../utils/errors";
import type { IBookingService } from "./interfaces/booking.service.interface";

const CITY_TIME_ZONE = "Asia/Kolkata";

export class BookingService implements IBookingService {
  constructor(
    private readonly bookings: IBookingRepository,
    private readonly ambulances: IAmbulanceRepository,
    private readonly outbox: IOutboxRepository,
    private readonly strategy: AssignmentStrategy,
  ) {}

  async create(input: NewBooking): Promise<BookingDetails> {
    // Two writes that must succeed together, so they share one transaction.
    const id = await DbClient.withTransaction(async (client) => {
      const newId = await this.bookings.create(input, client);
      await this.bookings.addStatusChange(newId, "requested", client);
      return newId;
    });
    return this.getById(id);
  }

  list(filter: BookingFilter): Promise<{ items: Booking[]; total: number }> {
    return this.bookings.list(filter);
  }

  async getById(id: number): Promise<BookingDetails> {
    const booking = await this.bookings.findById(id);
    if (!booking) throw new NotFoundError("Booking", id);
    return {
      ...booking,
      statusHistory: await this.bookings.findStatusHistory(id),
    };
  }

  async assign(id: number): Promise<BookingDetails> {
    await DbClient.withTransaction(async (client) => {
      // 1. Lock the booking, so it cannot get two ambulances.
      const booking = await this.lockBooking(id, client);
      assertTransition(booking.status, "assigned");

      // 2. Take the best free ambulance. Two dispatchers can never take the same one.
      const ambulance = await this.claimBestAmbulance(booking, client);
      const etaMinutes = estimateEtaMinutes(ambulance.location, booking.pickup);

      // 3. Save the assignment and the event for the notification worker.
      await this.bookings.assignAmbulance(id, ambulance.id, etaMinutes, client);
      await this.bookings.addStatusChange(id, "assigned", client);
      await this.outbox.add(
        this.buildEvent(
          "booking.assigned",
          booking,
          ambulance.vehicleNumber,
          etaMinutes,
        ),
        client,
      );
    });
    return this.getById(id);
  }

  async changeStatus(id: number, next: BookingStatus): Promise<BookingDetails> {
    await DbClient.withTransaction(async (client) => {
      const booking = await this.lockBooking(id, client);
      assertTransition(booking.status, next);
      if (next === "assigned") {
        // A booking must never be "assigned" without an ambulance.
        throw new ConflictError(
          "USE_ASSIGN_ENDPOINT",
          `Use POST /api/bookings/${id}/assign to assign an ambulance.`,
        );
      }

      await this.bookings.updateStatus(id, next, client);
      await this.bookings.addStatusChange(id, next, client);

      if (booking.ambulance && releasesAmbulance(next)) {
        await this.ambulances.release(booking.ambulance.id, client);
      }
      if (booking.ambulance && next === "completed") {
        await this.outbox.add(
          this.buildEvent(
            "booking.completed",
            booking,
            booking.ambulance.vehicleNumber,
            null,
          ),
          client,
        );
      }
    });
    return this.getById(id);
  }

  dailySummary(date?: string): Promise<DailySummary> {
    // 'en-CA' formats a date as YYYY-MM-DD.
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: CITY_TIME_ZONE,
    });
    return this.bookings.dailySummary(date ?? today, CITY_TIME_ZONE);
  }

  private async lockBooking(id: number, client: PoolClient): Promise<Booking> {
    const booking = await this.bookings.findByIdForUpdate(id, client);
    if (!booking) throw new NotFoundError("Booking", id);
    return booking;
  }

  private async claimBestAmbulance(
    booking: Booking,
    client: PoolClient,
  ): Promise<Ambulance> {
    const free = await this.ambulances.findAvailable(client);
    // Best first: ALS before BLS for critical bookings, then nearest.
    for (const candidate of this.strategy.rank(booking, free)) {
      if (await this.ambulances.claim(candidate.id, client)) return candidate;
    }
    throw new ConflictError(
      "NO_AMBULANCE_AVAILABLE",
      "No ambulance is available right now.",
    );
  }

  private buildEvent(
    type: BookingEventType,
    booking: Booking,
    vehicleNumber: string,
    etaMinutes: number | null,
  ): BookingEvent {
    return {
      eventId: randomUUID(),
      type,
      occurredAt: new Date().toISOString(),
      bookingId: booking.id,
      patientName: booking.patientName,
      phone: booking.phone,
      destinationHospital: booking.destinationHospital,
      vehicleNumber,
      etaMinutes,
    };
  }
}
