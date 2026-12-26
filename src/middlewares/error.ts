import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { sendError } from "../utils/response";

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message);
    return;
  }

  // Handle MongoDB duplicate key error (E11000)
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === 11000
  ) {
    sendError(res, 409, "DUPLICATE_DATA", "Data sudah terdaftar.");
    return;
  }

  // Handle malformed JSON body from express.json()
  if (err instanceof SyntaxError && "body" in err) {
    sendError(res, 400, "INVALID_JSON", "Format JSON tidak valid.");
    return;
  }

  console.error("[UnhandledError]", err instanceof Error ? err.message : "Unknown error");
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "Terjadi kesalahan pada server.");
}
