import { Router } from "express";
import bookingController from "../DIs/booking.di";
import { validate } from "../middlewares/validate.middleware";
import {
  changeStatusSchema,
  createBookingSchema,
  idSchema,
  listBookingsSchema,
  summarySchema,
} from "../validations";

const bookingRouter = Router();

bookingRouter.post(
  "/",
  validate(createBookingSchema, "body"),
  bookingController.create,
);
bookingRouter.get(
  "/",
  validate(listBookingsSchema, "query"),
  bookingController.list,
);
bookingRouter.get(
  "/summary/daily",
  validate(summarySchema, "query"),
  bookingController.dailySummary,
);
bookingRouter.get(
  "/:id",
  validate(idSchema, "params"),
  bookingController.getById,
);
bookingRouter.post(
  "/:id/assign",
  validate(idSchema, "params"),
  bookingController.assign,
);
bookingRouter.patch(
  "/:id/status",
  validate(idSchema, "params"),
  validate(changeStatusSchema, "body"),
  bookingController.changeStatus,
);

export default bookingRouter;
