import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../utils/errors";

/**
 * Checks req.body, req.params or req.query against a zod schema.
 *  - Valid: the cleaned values are saved in res.locals[source] for the controller.
 *  - Invalid: only the FIRST problem is returned, so the client fixes one thing at a time.
 */
export const validate =
  (schema: ZodType, source: "body" | "params" | "query") =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const firstIssue = result.error.issues[0]!;
      next(
        new ValidationError(
          firstIssue.path.join(".") || source,
          firstIssue.message,
        ),
      );
      return;
    }

    res.locals[source] = result.data;
    next();
  };
