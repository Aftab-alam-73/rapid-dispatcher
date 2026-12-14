import { describe, expect, it } from "vitest";
import { NearestAmbulanceStrategy } from "../../src/domain/assignmentStrategy";
import { distanceKm, estimateEtaMinutes } from "../../src/domain/geo";
import type { Ambulance, AmbulanceType } from "../../src/types/ambulance.types";

const pickup = { latitude: 17.4, longitude: 78.45 };
const ambulance = (
  id: number,
  type: AmbulanceType,
  latitudeOffset: number,
): Ambulance => ({
  id,
  type,
  vehicleNumber: `TEST-${id}`,
  status: "available",
  location: {
    latitude: pickup.latitude + latitudeOffset,
    longitude: pickup.longitude,
  },
});

const nearBls = ambulance(1, "BLS", 0.01);
const midAls = ambulance(2, "ALS", 0.05);
const farAls = ambulance(3, "ALS", 0.2);
const farBls = ambulance(4, "BLS", 0.3);

const strategy = new NearestAmbulanceStrategy();
const ids = (list: Ambulance[]) => list.map((a) => a.id);

describe("NearestAmbulanceStrategy", () => {
  const fleet = [farBls, farAls, nearBls, midAls];

  it.each(["urgent", "normal"] as const)(
    "picks by distance only for %s bookings",
    (priority) => {
      expect(ids(strategy.rank({ pickup, priority }, fleet))).toEqual([
        1, 2, 3, 4,
      ]);
    },
  );

  it("puts every ALS ahead of a nearer BLS for critical bookings", () => {
    expect(ids(strategy.rank({ pickup, priority: "critical" }, fleet))).toEqual(
      [2, 3, 1, 4],
    );
  });

  it("falls back to BLS for a critical booking when no ALS is free", () => {
    const ranked = strategy.rank({ pickup, priority: "critical" }, [
      farBls,
      nearBls,
    ]);
    expect(ids(ranked)).toEqual([1, 4]);
  });

  it("returns nothing when no ambulance is available", () => {
    expect(strategy.rank({ pickup, priority: "critical" }, [])).toEqual([]);
  });

  it("does not reorder the list it was given", () => {
    const input = [farBls, nearBls];
    strategy.rank({ pickup, priority: "normal" }, input);
    expect(ids(input)).toEqual([4, 1]);
  });
});

describe("distance and ETA", () => {
  it("measures about 111 km per degree of latitude", () => {
    expect(
      distanceKm(pickup, { latitude: 18.4, longitude: 78.45 }),
    ).toBeCloseTo(111.2, 0);
  });

  it("never estimates less than a minute", () => {
    expect(estimateEtaMinutes(pickup, pickup)).toBe(1);
  });
});
