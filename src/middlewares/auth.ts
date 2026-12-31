import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { toIdString } from "../utils/objectId";
import { verifyAccessToken } from "../utils/token";

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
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

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(401, "INVALID_TOKEN", "Token tidak valid atau sudah kadaluarsa.");
    }

    const school = res.locals.school;
    if (!school) {
      throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks sekolah belum tersedia.");
    }

    // Isolasi tenant: schoolId di token wajib sama dengan sekolah dari URL slug
    if (payload.schoolId !== toIdString(school._id)) {
      throw new AppError(403, "TENANT_MISMATCH", "Token tidak berlaku untuk sekolah ini.");
    }

    res.locals.user = payload;
    next();
  } catch (err) {
    next(err);
  }
}
