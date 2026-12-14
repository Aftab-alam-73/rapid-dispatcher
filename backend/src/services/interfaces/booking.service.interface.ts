import type {
  Booking,
  BookingDetails,
  BookingFilter,
  BookingStatus,
  DailySummary,
  NewBooking,
} from "../../types/bookings.types";

export interface IBookingService {
  create(input: NewBooking): Promise<BookingDetails>;
  list(filter: BookingFilter): Promise<{ items: Booking[]; total: number }>;
  getById(id: number): Promise<BookingDetails>;
  assign(id: number): Promise<BookingDetails>;
  changeStatus(id: number, next: BookingStatus): Promise<BookingDetails>;
  dailySummary(date?: string): Promise<DailySummary>;
}
