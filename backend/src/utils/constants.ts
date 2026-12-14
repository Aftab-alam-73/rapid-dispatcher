export const BOOKING_STATUSES = [
  "requested",
  "assigned",
  "en_route",
  "at_pickup",
  "to_hospital",
  "completed",
  "cancelled",
] as const;

export const AMBULANCE_TYPES = ["BLS", "ALS"] as const;
export const PRIORITIES = ["critical", "urgent", "normal"] as const;
