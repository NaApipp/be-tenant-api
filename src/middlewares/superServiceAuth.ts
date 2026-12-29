import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { verifyToken } from "../utils/jwt";

export function superServiceAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Token tidak ditemukan. Gunakan header: Authorization: Bearer <token>."
      );
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      throw new AppError(401, "UNAUTHORIZED", "Token tidak boleh kosong.");
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      throw new AppError(401, "INVALID_TOKEN", "Token tidak valid atau sudah kadaluarsa.");
    }

    if (decoded.role !== "super_service") {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Endpoint ini khusus untuk role super_service."
      );
    }

    res.locals.superServiceUser = decoded;
    next();
  } catch (err) {
    next(err);
  }
}
