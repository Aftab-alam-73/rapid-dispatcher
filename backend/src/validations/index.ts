import { z } from "zod";
import { BOOKING_STATUSES, PRIORITIES } from "../utils/constants";

const requiredText = (max: number) =>
  z
    .string({ error: "is required and must be text" })
    .trim()
    .min(1, "cannot be empty")
    .max(max, `must be at most ${max} characters`)
    // PostgreSQL cannot store a null character in text.
    .refine((value) => !value.includes("\0"), "contains an invalid character");

const coordinate = (limit: number) =>
  z
    .number({ error: "is required and must be a number" })
    .min(-limit, `must be between -${limit} and ${limit}`)
    .max(limit, `must be between -${limit} and ${limit}`);

export const createBookingSchema = z.object(
  {
    patientName: requiredText(100),
    phone: z
      .string({ error: "is required and must be text" })
      .trim()
      .regex(
        /^(\+91)?[6-9]\d{9}$/,
        "must be a 10-digit Indian mobile number, optionally with +91",
      ),
    pickup: z.object(
      { latitude: coordinate(90), longitude: coordinate(180) },
      { error: "is required and must have latitude and longitude" },
    ),
    destinationHospital: requiredText(150),
    priority: z.enum(PRIORITIES, {
      error: `must be one of: ${PRIORITIES.join(", ")}`,
    }),
  },
  { error: "must be a JSON object" },
);

const statusFilter = z
  .string({ error: "must be a comma-separated list" })
  .transform((value) => value.split(","))
  .pipe(
    z.array(
      z.enum(BOOKING_STATUSES, {
        error: `must be from: ${BOOKING_STATUSES.join(", ")}`,
      }),
    ),
  );

export const listBookingsSchema = z.object({
  status: statusFilter.optional(),
  priority: z
    .enum(PRIORITIES, { error: `must be one of: ${PRIORITIES.join(", ")}` })
    .optional(),
  page: z.coerce
    .number({ error: "must be a whole number from 1 to 100000" })
    .int("must be a whole number from 1 to 100000")
    .min(1, "must be a whole number from 1 to 100000")
    .max(100000, "must be a whole number from 1 to 100000")
    .default(1),
  limit: z.coerce
    .number({ error: "must be a whole number from 1 to 100" })
    .int("must be a whole number from 1 to 100")
    .min(1, "must be a whole number from 1 to 100")
    .max(100, "must be a whole number from 1 to 100")
    .default(20),
});

export const changeStatusSchema = z.object(
  {
    status: z.enum(BOOKING_STATUSES, {
      error: `must be one of: ${BOOKING_STATUSES.join(", ")}`,
    }),
  },
  { error: "must be a JSON object" },
);

export const idSchema = z.object({
  // The upper bound is the largest value a PostgreSQL integer can hold.
  id: z.coerce
    .number({ error: "must be a positive integer" })
    .int()
    .positive()
    .max(2147483647),
});

export const summarySchema = z.object({
  date: z.iso.date({ error: "must be a date in YYYY-MM-DD format" }).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
export type IdParams = z.infer<typeof idSchema>;
export type SummaryQuery = z.infer<typeof summarySchema>;
