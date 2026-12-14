import { BOOKING_STATUSES, PRIORITIES } from "../utils/constants";
import { AmbulanceType, Location } from "./ambulance.types";

export type Priority = (typeof PRIORITIES)[number];

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Booking {
  id: number;
  patientName: string;
  phone: string;
  pickup: Location;
  destinationHospital: string;
  priority: Priority;
  status: BookingStatus;
  ambulance: { id: number; vehicleNumber: string; type: AmbulanceType } | null;
  etaMinutes: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatusChange {
  status: BookingStatus;
  changedAt: string;
}

export interface BookingDetails extends Booking {
  statusHistory: StatusChange[];
}

export interface NewBooking {
  patientName: string;
  phone: string;
  pickup: Location;
  destinationHospital: string;
  priority: Priority;
}

export type BookingEventType = "booking.assigned" | "booking.completed";

export interface BookingEvent {
  eventId: string;
  type: BookingEventType;
  occurredAt: string;
  bookingId: number;
  patientName: string;
  phone: string;
  destinationHospital: string;
  vehicleNumber: string;
  etaMinutes: number | null;
}

export interface BookingFilter {
  statuses?: BookingStatus[];
  priority?: Priority;
  limit: number;
  offset: number;
}

export interface DailySummary {
  date: string;
  total: number;
  byStatus: Record<BookingStatus, number>;
  averageMinutesToPickup: number | null;
}
