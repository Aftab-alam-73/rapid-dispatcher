import { AmbulanceController } from "../controllers/ambulance.controller";
import { DbClient } from "../db/dbClient";
import { PgAmbulanceRepository } from "../repositories/ambulance.repository";
import { AmbulanceService } from "../services/ambulance.service";

const ambulanceRepository = new PgAmbulanceRepository(DbClient.getInstance());
const ambulanceService = new AmbulanceService(ambulanceRepository);

export default new AmbulanceController(ambulanceService);
