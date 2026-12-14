import { BookingStatus } from "../types/bookings.types";
import { ConflictError } from "./errors";

/** The single source of truth for which status may follow which. */
const ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  requested: ["assigned", "cancelled"],
  assigned: ["en_route", "cancelled"],
  en_route: ["at_pickup", "cancelled"],
  at_pickup: ["to_hospital", "cancelled"],
  to_hospital: ["completed"],
  completed: [],
  cancelled: [],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransition(from, to)) {
    const allowed = ALLOWED_TRANSITIONS[from].join(", ") || "none";
    throw new ConflictError(
      "INVALID_STATUS_TRANSITION",
      `Cannot move a booking from '${from}' to '${to}'. Allowed next statuses: ${allowed}.`,
    );
  }
}

/** A finished booking no longer holds its ambulance. */
export function releasesAmbulance(status: BookingStatus): boolean {
  return status === "completed" || status === "cancelled";
}
