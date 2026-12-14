export type AmbulanceType = "BLS" | "ALS";
export type AmbulanceStatus = "available" | "busy";
export type Priority = "critical" | "urgent" | "normal";

export type BookingStatus =
  | "requested"
  | "assigned"
  | "en_route"
  | "at_pickup"
  | "to_hospital"
  | "completed"
  | "cancelled";

export interface Location {
  latitude: number;
  longitude: number;
}

export interface Ambulance {
  id: number;
  vehicleNumber: string;
  type: AmbulanceType;
  location: Location;
  status: AmbulanceStatus;
}

export interface AssignedAmbulanceSummary {
  id: number;
  vehicleNumber: string;
  type: AmbulanceType;
}

export interface Booking {
  id: number;
  patientName: string;
  phone: string;
  pickup: Location;
  destinationHospital: string;
  priority: Priority;
  status: BookingStatus;
  ambulance: AssignedAmbulanceSummary | null;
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

export interface NewBookingPayload {
  patientName: string;
  phone: string;
  pickup: Location;
  destinationHospital: string;
  priority: Priority;
}

export interface PaginatedBookingsResponse {
  data: Booking[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DailySummary {
  date: string;
  total: number;
  byStatus: Record<BookingStatus, number>;
  averageMinutesToPickup: number | null;
}
