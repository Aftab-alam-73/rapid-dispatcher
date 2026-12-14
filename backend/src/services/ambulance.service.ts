import type { IAmbulanceRepository } from "../repositories/interfaces/ambulance.repository.interface";
import type { Ambulance } from "../types/ambulance.types";
import type { IAmbulanceService } from "./interfaces/ambulance.service.interface";

export class AmbulanceService implements IAmbulanceService {
  constructor(private readonly ambulances: IAmbulanceRepository) {}

  list(): Promise<Ambulance[]> {
    return this.ambulances.list();
  }
}
