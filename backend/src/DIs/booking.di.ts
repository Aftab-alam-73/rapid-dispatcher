import { BookingController } from "../controllers/booking.controller";
import { DbClient } from "../db/dbClient";
import { NearestAmbulanceStrategy } from "../domain/assignmentStrategy";
import { PgAmbulanceRepository } from "../repositories/ambulance.repository";
import { PgBookingRepository } from "../repositories/booking.repository";
import { PgOutboxRepository } from "../repositories/outbox.repository";
import { BookingService } from "../services/booking.service";

const pool = DbClient.getInstance();

const bookingService = new BookingService(
  new PgBookingRepository(pool),
  new PgAmbulanceRepository(pool),
  new PgOutboxRepository(),
  new NearestAmbulanceStrategy(),
);

export default new BookingController(bookingService);
