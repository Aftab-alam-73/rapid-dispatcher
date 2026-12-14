import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DbClient } from "../../src/db/dbClient";
import { PgAmbulanceRepository } from "../../src/repositories/ambulance.repository";
import { prepareTestDatabase, resetData } from "./globalDatabase";

const pool = DbClient.getInstance();
const ambulances = new PgAmbulanceRepository(pool);

const statusOfFirstAmbulance = async () => (await ambulances.list())[0]!.status;

beforeAll(prepareTestDatabase);
beforeEach(resetData);
afterAll(() => pool.end());

describe("DbClient.withTransaction", () => {
  it("keeps every change when the work succeeds", async () => {
    await DbClient.withTransaction(async (client) => {
      await ambulances.claim(1, client);
    });
    expect(await statusOfFirstAmbulance()).toBe("busy");
  });

  it("undoes every change when the work throws", async () => {
    await expect(
      DbClient.withTransaction(async (client) => {
        await ambulances.claim(1, client); // busy inside the transaction...
        throw new Error("something failed");
      }),
    ).rejects.toThrow("something failed");

    expect(await statusOfFirstAmbulance()).toBe("available"); // ...but rolled back
  });

  it("does not leak connections after failures", async () => {
    for (let i = 0; i < 30; i++) {
      await DbClient.withTransaction(async () => {
        throw new Error("fail");
      }).catch(() => undefined);
    }
    // The default pool has 10 connections, so this hangs if any were never released.
    expect(await statusOfFirstAmbulance()).toBe("available");
  });
});
