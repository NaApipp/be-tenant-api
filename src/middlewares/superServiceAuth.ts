import { Request, Response, NextFunction } from "express";
import { getAdminDb } from "../config/mongo";
import { hashToken } from "../utils/crypto";
import { AppError } from "../utils/errors";
import { verifyToken } from "../utils/jwt";

export const SUPER_SERVICE_REVOKED_TOKENS_COLLECTION = "super_service_revoked_tokens";

export async function superServiceAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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

    const adminDb = await getAdminDb();
    const revoked = await adminDb
      .collection(SUPER_SERVICE_REVOKED_TOKENS_COLLECTION)
      .findOne({ tokenHash: hashToken(token) }, { projection: { _id: 1 } });

    if (revoked) {
      throw new AppError(401, "TOKEN_REVOKED", "Sesi sudah logout. Silakan login kembali.");
    }

    res.locals.superServiceUser = decoded;
    res.locals.superServiceToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
