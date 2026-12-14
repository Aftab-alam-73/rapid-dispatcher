import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../../src/app";
import { DbClient } from "../../src/db/dbClient";
import { SEED_AMBULANCES } from "../../src/db/seed";
import { OutboxRelay } from "../../src/messaging/outboxRelay";
import { PgOutboxRepository } from "../../src/repositories/outbox.repository";
import type { BookingEvent } from "../../src/types/bookings.types";
import { prepareTestDatabase, resetData } from "./globalDatabase";

const pool = DbClient.getInstance();

beforeAll(prepareTestDatabase);
beforeEach(resetData);
afterAll(() => pool.end());

// Right next to TS09AB1002, a BLS ambulance in Banjara Hills.
const validBooking = {
  patientName: "Test Patient",
  phone: "9000000001",
  pickup: { latitude: 17.4156, longitude: 78.4347 },
  destinationHospital: "City Care Hospital",
  priority: "normal",
};

async function createBooking(overrides: object = {}): Promise<number> {
  const res = await request(app)
    .post("/api/bookings")
    .send({ ...validBooking, ...overrides })
    .expect(201);
  return res.body.id;
}

const assign = (id: number) => request(app).post(`/api/bookings/${id}/assign`);
const setStatus = (id: number, status: string) =>
  request(app).patch(`/api/bookings/${id}/status`).send({ status });

const availableCount = async () => {
  const res = await request(app).get("/api/ambulances").expect(200);
  return res.body.data.filter(
    (a: { status: string }) => a.status === "available",
  ).length;
};

describe("creating and reading bookings", () => {
  it("creates a booking with its first history entry", async () => {
    const id = await createBooking();
    const res = await request(app).get(`/api/bookings/${id}`).expect(200);
    expect(res.body).toMatchObject({ status: "requested", ambulance: null });
    expect(
      res.body.statusHistory.map((h: { status: string }) => h.status),
    ).toEqual(["requested"]);
  });

  it.each([
    ["patientName", { patientName: "   " }],
    ["patientName", { patientName: "a\u0000b" }],
    ["phone", { phone: "12345" }],
    ["pickup.latitude", { pickup: { latitude: 120, longitude: 78 } }],
    ["priority", { priority: "high" }],
    ["destinationHospital", { destinationHospital: undefined }],
  ])("returns 400 naming the bad field: %s", async (field, override) => {
    const res = await request(app)
      .post("/api/bookings")
      .send({ ...validBooking, ...override })
      .expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it("reports only the first problem when several fields are invalid", async () => {
    const res = await request(app)
      .post("/api/bookings")
      .send({
        ...validBooking,
        patientName: "",
        phone: "12345",
        priority: "high",
      })
      .expect(400);
    expect(res.body.error.details).toHaveLength(1);
    expect(res.body.error.message).toBe("patientName: cannot be empty");
  });

  it("returns clear 4xx errors for bad JSON, bad ids and missing bookings", async () => {
    await request(app)
      .post("/api/bookings")
      .set("Content-Type", "application/json")
      .send("{")
      .expect(400);
    await request(app).post("/api/bookings").expect(400);
    await request(app).get("/api/bookings/abc").expect(400);
    await request(app).get("/api/bookings/99999999999").expect(400);
    await request(app).get("/api/bookings/999").expect(404);
    await assign(999).expect(404);
  });

  it("filters, paginates and lists critical bookings first", async () => {
    await createBooking({ priority: "normal" });
    await createBooking({ priority: "urgent" });
    const critical = await createBooking({ priority: "critical" });
    await setStatus(critical, "cancelled").expect(200);

    const all = await request(app).get("/api/bookings?limit=2").expect(200);
    expect(all.body.data.map((b: { priority: string }) => b.priority)).toEqual([
      "critical",
      "urgent",
    ]);
    expect(all.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const filtered = await request(app).get(
      "/api/bookings?status=requested&priority=urgent",
    );
    expect(filtered.body.pagination.total).toBe(1);

    await request(app).get("/api/bookings?status=nope").expect(400);
    const badLimit = await request(app)
      .get("/api/bookings?limit=1000")
      .expect(400);
    expect(badLimit.body.error.message).toBe(
      "limit: must be a whole number from 1 to 100",
    );
  });
});

describe("assignment", () => {
  it("assigns the nearest ambulance and marks it busy", async () => {
    const res = await assign(await createBooking()).expect(200);
    expect(res.body.status).toBe("assigned");
    expect(res.body.ambulance.vehicleNumber).toBe("TS09AB1002");
    expect(res.body.etaMinutes).toBeGreaterThan(0);
    expect(await availableCount()).toBe(SEED_AMBULANCES.length - 1);
  });

  it("sends an ALS ambulance to a critical booking even when a BLS is nearer", async () => {
    const res = await assign(
      await createBooking({ priority: "critical" }),
    ).expect(200);
    expect(res.body.ambulance.type).toBe("ALS");
  });

  it("falls back to BLS for critical when every ALS is busy", async () => {
    await pool.query(
      `UPDATE ambulances SET status = 'busy' WHERE type = 'ALS'`,
    );
    const res = await assign(
      await createBooking({ priority: "critical" }),
    ).expect(200);
    expect(res.body.ambulance.type).toBe("BLS");
  });

  it("returns 409 when no ambulance is free, leaving the booking unchanged", async () => {
    await pool.query(`UPDATE ambulances SET status = 'busy'`);
    const id = await createBooking();
    const res = await assign(id).expect(409);
    expect(res.body.error.code).toBe("NO_AMBULANCE_AVAILABLE");
    expect((await request(app).get(`/api/bookings/${id}`)).body.status).toBe(
      "requested",
    );
  });

  it("never gives one ambulance to two bookings under concurrent requests", async () => {
    const ids = await Promise.all(
      Array.from({ length: 30 }, () => createBooking()),
    );
    const responses = await Promise.all(ids.map((id) => assign(id)));

    const winners = responses.filter((r) => r.status === 200);
    const losers = responses.filter((r) => r.status !== 200);
    expect(winners).toHaveLength(SEED_AMBULANCES.length);
    expect(new Set(winners.map((r) => r.body.ambulance.id)).size).toBe(
      SEED_AMBULANCES.length,
    );
    expect(losers.every((r) => r.status === 409)).toBe(true);
  });

  it("assigns one ambulance when the same booking is clicked many times at once", async () => {
    const id = await createBooking();
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => assign(id)),
    );

    expect(responses.map((r) => r.status).sort()).toEqual([
      200, 409, 409, 409, 409,
    ]);
    expect(await availableCount()).toBe(SEED_AMBULANCES.length - 1);
  });
});

describe("status changes", () => {
  it("walks the full flow, records history and frees the ambulance", async () => {
    const id = await createBooking();
    await assign(id).expect(200);
    for (const status of [
      "en_route",
      "at_pickup",
      "to_hospital",
      "completed",
    ]) {
      await setStatus(id, status).expect(200);
    }
    const res = await request(app).get(`/api/bookings/${id}`);
    expect(
      res.body.statusHistory.map((h: { status: string }) => h.status),
    ).toEqual([
      "requested",
      "assigned",
      "en_route",
      "at_pickup",
      "to_hospital",
      "completed",
    ]);
    expect(await availableCount()).toBe(SEED_AMBULANCES.length);
  });

  it("frees the ambulance on cancel", async () => {
    const id = await createBooking();
    await assign(id).expect(200);
    await setStatus(id, "cancelled").expect(200);
    expect(await availableCount()).toBe(SEED_AMBULANCES.length);
  });

  it("rejects illegal moves with 409", async () => {
    const id = await createBooking();
    await setStatus(id, "en_route").expect(409);
    await setStatus(id, "assigned").expect(409); // must go through /assign
    await assign(id).expect(200);
    await setStatus(id, "completed").expect(409);
    await setStatus(id, "en_route").expect(200);
    await setStatus(id, "at_pickup").expect(200);
    await setStatus(id, "to_hospital").expect(200);
    await setStatus(id, "cancelled").expect(409);
    await setStatus(id, "flying").expect(400);
  });
});

describe("events and summary", () => {
  it("publishes assigned and completed events exactly once each", async () => {
    const published: BookingEvent[] = [];
    const relay = new OutboxRelay(new PgOutboxRepository(), {
      publish: async (event) => void published.push(event),
    });
    const id = await createBooking();
    await assign(id);
    for (const status of [
      "en_route",
      "at_pickup",
      "to_hospital",
      "completed",
    ]) {
      await setStatus(id, status);
    }

    expect(await relay.publishPending()).toBe(2);
    expect(await relay.publishPending()).toBe(0);
    expect(published.map((e) => e.type)).toEqual([
      "booking.assigned",
      "booking.completed",
    ]);
  });

  it("keeps an event for retry when the queue is down", async () => {
    await assign(await createBooking());
    const broken = new OutboxRelay(new PgOutboxRepository(), {
      publish: async () => {
        throw new Error("queue down");
      },
    });
    await expect(broken.publishPending()).rejects.toThrow("queue down");

    const working = new OutboxRelay(new PgOutboxRepository(), {
      publish: async () => {},
    });
    expect(await working.publishPending()).toBe(1);
  });

  it("summarises the day", async () => {
    const id = await createBooking();
    await createBooking();
    await assign(id);
    await setStatus(id, "en_route");
    await setStatus(id, "at_pickup");

    const res = await request(app)
      .get("/api/bookings/summary/daily")
      .expect(200);
    expect(res.body.total).toBe(2);
    expect(res.body.byStatus).toMatchObject({
      requested: 1,
      at_pickup: 1,
      completed: 0,
    });
    expect(res.body.averageMinutesToPickup).toBeGreaterThanOrEqual(0);
    await request(app)
      .get("/api/bookings/summary/daily?date=2026-13-40")
      .expect(400);
  });
});
