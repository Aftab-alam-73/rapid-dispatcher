import type { Ambulance } from "../../types/ambulance.types";

export interface IAmbulanceService {
  list(): Promise<Ambulance[]>;
}
