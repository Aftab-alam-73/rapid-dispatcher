export class AppError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(field: string, message: string) {
    super(400, "VALIDATION_ERROR", `${field}: ${message}`, [
      { field, message },
    ]);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: number) {
    super(404, "NOT_FOUND", `${resource} ${id} was not found`);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}
