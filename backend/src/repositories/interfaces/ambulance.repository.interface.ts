import type { Queryable } from "../../db/dbClient";
import type { Ambulance } from "../../types/ambulance.types";

export interface IAmbulanceRepository {
  list(): Promise<Ambulance[]>;
  findAvailable(client: Queryable): Promise<Ambulance[]>;
  /** Marks an available ambulance busy. Returns false if someone else got it first. */
  claim(id: number, client: Queryable): Promise<boolean>;
  release(id: number, client: Queryable): Promise<void>;
}
