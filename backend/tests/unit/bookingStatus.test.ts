import { describe, expect, it } from "vitest";
import type { BookingStatus } from "../../src/types/bookings.types";
import {
  assertTransition,
  canTransition,
  releasesAmbulance,
} from "../../src/utils/booking.utils";
import { BOOKING_STATUSES } from "../../src/utils/constants";

// Written out independently of the implementation, straight from the assignment.
const ALLOWED = new Set([
  "requested>assigned",
  "assigned>en_route",
  "en_route>at_pickup",
  "at_pickup>to_hospital",
  "to_hospital>completed",
  "requested>cancelled",
  "assigned>cancelled",
  "en_route>cancelled",
  "at_pickup>cancelled",
]);

const everyPair = BOOKING_STATUSES.flatMap((from) =>
  BOOKING_STATUSES.map((to): [BookingStatus, BookingStatus] => [from, to]),
);

describe("booking status rules", () => {
  it.each(everyPair)("%s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(ALLOWED.has(`${from}>${to}`));
  });

  it("rejects an illegal move with a 409", () => {
    expect(() => assertTransition("to_hospital", "cancelled")).toThrowError(
      expect.objectContaining({
        httpStatus: 409,
        code: "INVALID_STATUS_TRANSITION",
      }),
    );
  });

  it("releases the ambulance only when a booking is finished", () => {
    expect(BOOKING_STATUSES.filter(releasesAmbulance)).toEqual([
      "completed",
      "cancelled",
    ]);
  });
});
