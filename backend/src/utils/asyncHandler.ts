import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wraps an async controller so that any error it throws is passed to the
 * error middleware. (Express 5 also does this by itself; this keeps it explicit.)
 */
export const asyncHandler =
  (
    controller: (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => Promise<void>,
  ): RequestHandler =>
  (req, res, next) => {
    controller(req, res, next).catch(next);
  };
