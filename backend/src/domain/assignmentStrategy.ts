import { distanceKm } from "./geo";

import { Ambulance, Location } from "../types/ambulance.types";
import { Priority } from "../types/bookings.types";

export interface AssignmentRequest {
  pickup: Location;
  priority: Priority;
}

/**
 * Orders available ambulances from best to worst for a booking.
 * A ranked list (not a single winner) lets the caller fall back to the next one
 * when another dispatcher claims the first choice.
 */
export interface AssignmentStrategy {
  rank(
    request: AssignmentRequest,
    available: readonly Ambulance[],
  ): Ambulance[];
}

/**
 * Nearest first. For critical bookings every ALS ambulance comes before every BLS
 * ambulance, so BLS is used only when no ALS is free.
 */
export class NearestAmbulanceStrategy implements AssignmentStrategy {
  rank(
    { pickup, priority }: AssignmentRequest,
    available: readonly Ambulance[],
  ): Ambulance[] {
    const alsFirst = (ambulance: Ambulance) =>
      priority === "critical" && ambulance.type === "ALS" ? 0 : 1;

    return [...available].sort(
      (a, b) =>
        alsFirst(a) - alsFirst(b) ||
        distanceKm(pickup, a.location) - distanceKm(pickup, b.location) ||
        a.id - b.id,
    );
  }
}
