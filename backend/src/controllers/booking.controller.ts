import type { IBookingService } from "../services/interfaces/booking.service.interface";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  ChangeStatusInput,
  CreateBookingInput,
  IdParams,
  ListBookingsQuery,
  SummaryQuery,
} from "../validations";

/**
 * Input is already validated by the validate middleware and waits in res.locals.
 * The controller only calls the service and shapes the response.
 */
export class BookingController {
  constructor(private readonly service: IBookingService) {}

  create = asyncHandler(async (_req, res) => {
    const input = res.locals.body as CreateBookingInput;
    res.status(201).json(await this.service.create(input));
  });

  list = asyncHandler(async (_req, res) => {
    const { status, priority, page, limit } = res.locals
      .query as ListBookingsQuery;
    const { items, total } = await this.service.list({
      statuses: status,
      priority,
      limit,
      offset: (page - 1) * limit,
    });
    res.json({
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  getById = asyncHandler(async (_req, res) => {
    const { id } = res.locals.params as IdParams;
    res.json(await this.service.getById(id));
  });

  assign = asyncHandler(async (_req, res) => {
    const { id } = res.locals.params as IdParams;
    res.json(await this.service.assign(id));
  });

  changeStatus = asyncHandler(async (_req, res) => {
    const { id } = res.locals.params as IdParams;
    const { status } = res.locals.body as ChangeStatusInput;
    res.json(await this.service.changeStatus(id, status));
  });

  dailySummary = asyncHandler(async (_req, res) => {
    const { date } = res.locals.query as SummaryQuery;
    res.json(await this.service.dailySummary(date));
  });
}
