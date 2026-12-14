import type { IAmbulanceService } from "../services/interfaces/ambulance.service.interface";
import { asyncHandler } from "../utils/asyncHandler";

export class AmbulanceController {
  constructor(private readonly service: IAmbulanceService) {}

  list = asyncHandler(async (_req, res) => {
    res.json({ data: await this.service.list() });
  });
}
