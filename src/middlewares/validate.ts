import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";
import { AppError } from "../utils/errors";

interface ValidatedParts {
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, unknown>;
}

export function validate(schema: ZodType<ValidatedParts>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const details = result.error.issues
        .map((issue) => {
          const path = issue.path.slice(1).join(".");
          return path ? `${path}: ${issue.message}` : issue.message;
        })
        .join("; ");

      next(new AppError(400, "VALIDATION_ERROR", details || "Validasi input gagal."));
      return;
    }

    if (result.data.body !== undefined) {
      req.body = result.data.body;
    }
    if (result.data.query !== undefined) {
      res.locals.validatedQuery = result.data.query;
    }
    if (result.data.params !== undefined) {
      res.locals.validatedParams = result.data.params;
    }

    next();
  };
}
