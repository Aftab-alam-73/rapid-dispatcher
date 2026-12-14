import { BookingStatus } from "../types/dispatch";

const NEXT_STATUS_MAP: Record<BookingStatus, BookingStatus | null> = {
  requested: "assigned",
  assigned: "en_route",
  en_route: "at_pickup",
  at_pickup: "to_hospital",
  to_hospital: "completed",
  completed: null,
  cancelled: null,
};

const CANCELLABLE_STATUSES = new Set<BookingStatus>([
  "requested",
  "assigned",
  "en_route",
  "at_pickup",
]);

export function getNextStatus(status: BookingStatus): BookingStatus | null {
  return NEXT_STATUS_MAP[status];
}

export function canCancel(status: BookingStatus): boolean {
  return CANCELLABLE_STATUSES.has(status);
}

export function formatStatusLabel(status: BookingStatus): string {
  return status.replace(/_/g, " ");
}
