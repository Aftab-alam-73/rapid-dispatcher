import type { Pool } from "pg";
import type { Queryable } from "../db/dbClient";
import type { AmbulanceType } from "../types/ambulance.types";
import type {
  Booking,
  BookingFilter,
  BookingStatus,
  DailySummary,
  NewBooking,
  Priority,
  StatusChange,
} from "../types/bookings.types";
import { BOOKING_STATUSES } from "../utils/constants";
import type { IBookingRepository } from "./interfaces/booking.repository.interface";

interface BookingRow {
  id: number;
  patient_name: string;
  phone: string;
  pickup_latitude: number;
  pickup_longitude: number;
  destination_hospital: string;
  priority: Priority;
  status: BookingStatus;
  ambulance_id: number | null;
  vehicle_number: string | null;
  ambulance_type: AmbulanceType | null;
  eta_minutes: number | null;
  created_at: Date;
  updated_at: Date;
}

const SELECT_BOOKING = `
  SELECT b.*, a.vehicle_number, a.type AS ambulance_type
  FROM bookings b
  LEFT JOIN ambulances a ON a.id = b.ambulance_id`;

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    patientName: row.patient_name,
    phone: row.phone,
    pickup: { latitude: row.pickup_latitude, longitude: row.pickup_longitude },
    destinationHospital: row.destination_hospital,
    priority: row.priority,
    status: row.status,
    ambulance:
      row.ambulance_id !== null &&
      row.vehicle_number !== null &&
      row.ambulance_type !== null
        ? {
            id: row.ambulance_id,
            vehicleNumber: row.vehicle_number,
            type: row.ambulance_type,
          }
        : null,
    etaMinutes: row.eta_minutes,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export class PgBookingRepository implements IBookingRepository {
  constructor(private readonly pool: Pool) {}

  async create(booking: NewBooking, client: Queryable): Promise<number> {
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO bookings
         (patient_name, phone, pickup_latitude, pickup_longitude, destination_hospital, priority)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        booking.patientName,
        booking.phone,
        booking.pickup.latitude,
        booking.pickup.longitude,
        booking.destinationHospital,
        booking.priority,
      ],
    );
    return rows[0]!.id;
  }

  async findById(
    id: number,
    client: Queryable = this.pool,
  ): Promise<Booking | null> {
    const { rows } = await client.query<BookingRow>(
      `${SELECT_BOOKING} WHERE b.id = $1`,
      [id],
    );
    return rows[0] ? toBooking(rows[0]) : null;
  }

  async findByIdForUpdate(
    id: number,
    client: Queryable,
  ): Promise<Booking | null> {
    // Lock first, then read in a second statement so the joined ambulance is up to date.
    await client.query("SELECT id FROM bookings WHERE id = $1 FOR UPDATE", [
      id,
    ]);
    return this.findById(id, client);
  }

  async list(
    filter: BookingFilter,
  ): Promise<{ items: Booking[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filter.statuses?.length) {
      params.push(filter.statuses);
      conditions.push(`b.status = ANY($${params.length})`);
    }
    if (filter.priority) {
      params.push(filter.priority);
      conditions.push(`b.priority = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const count = await this.pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM bookings b ${where}`,
      params,
    );
    // Most urgent first; within a priority, whoever has waited longest.
    const { rows } = await this.pool.query<BookingRow>(
      `${SELECT_BOOKING} ${where}
       ORDER BY array_position(ARRAY['critical', 'urgent', 'normal'], b.priority), b.created_at, b.id
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, filter.limit, filter.offset],
    );
    return { items: rows.map(toBooking), total: count.rows[0]!.total };
  }

  async assignAmbulance(
    id: number,
    ambulanceId: number,
    etaMinutes: number,
    client: Queryable,
  ): Promise<void> {
    await client.query(
      `UPDATE bookings
       SET status = 'assigned', ambulance_id = $2, eta_minutes = $3, updated_at = now()
       WHERE id = $1`,
      [id, ambulanceId, etaMinutes],
    );
  }

  async updateStatus(
    id: number,
    status: BookingStatus,
    client: Queryable,
  ): Promise<void> {
    await client.query(
      "UPDATE bookings SET status = $2, updated_at = now() WHERE id = $1",
      [id, status],
    );
  }

  async addStatusChange(
    bookingId: number,
    status: BookingStatus,
    client: Queryable,
  ): Promise<void> {
    await client.query(
      "INSERT INTO booking_status_history (booking_id, status) VALUES ($1, $2)",
      [bookingId, status],
    );
  }

  async findStatusHistory(id: number): Promise<StatusChange[]> {
    const { rows } = await this.pool.query<{
      status: BookingStatus;
      changed_at: Date;
    }>(
      "SELECT status, changed_at FROM booking_status_history WHERE booking_id = $1 ORDER BY id",
      [id],
    );
    return rows.map((row) => ({
      status: row.status,
      changedAt: row.changed_at.toISOString(),
    }));
  }

  async dailySummary(date: string, timeZone: string): Promise<DailySummary> {
    // Covers bookings created on that calendar day in the given time zone.
    const dayFilter = `b.created_at >= ($1::date)::timestamp AT TIME ZONE $2
                   AND b.created_at <  ($1::date + 1)::timestamp AT TIME ZONE $2`;

    const counts = await this.pool.query<{
      status: BookingStatus;
      count: number;
    }>(
      `SELECT status, count(*)::int AS count FROM bookings b WHERE ${dayFilter} GROUP BY status`,
      [date, timeZone],
    );
    const pickup = await this.pool.query<{ minutes: number | null }>(
      `SELECT (avg(extract(epoch FROM h.changed_at - b.created_at)) / 60)::float8 AS minutes
       FROM bookings b
       JOIN booking_status_history h ON h.booking_id = b.id AND h.status = 'at_pickup'
       WHERE ${dayFilter}`,
      [date, timeZone],
    );

    const byStatus = Object.fromEntries(
      BOOKING_STATUSES.map((s) => [s, 0]),
    ) as Record<BookingStatus, number>;
    for (const row of counts.rows) byStatus[row.status] = row.count;
    const minutes = pickup.rows[0]?.minutes ?? null;

    return {
      date,
      total: counts.rows.reduce((sum, row) => sum + row.count, 0),
      byStatus,
      averageMinutesToPickup:
        minutes === null ? null : Math.round(minutes * 10) / 10,
    };
  }
}
