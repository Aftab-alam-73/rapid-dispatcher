import type { Location } from "../types/ambulance.types";

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line (great-circle) distance using the haversine formula. */
export function distanceKm(a: Location, b: Location): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

// Rough assumptions for a city: roads are longer than a straight line, and traffic is slow.
const ROAD_DETOUR_FACTOR = 1.4;
const AVERAGE_SPEED_KMPH = 30;

export function estimateEtaMinutes(from: Location, to: Location): number {
  const roadKm = distanceKm(from, to) * ROAD_DETOUR_FACTOR;
  return Math.max(1, Math.ceil((roadKm / AVERAGE_SPEED_KMPH) * 60));
}
