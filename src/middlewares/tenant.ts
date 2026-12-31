import { Request, Response, NextFunction } from "express";
import { getAdminDb, getTenantDb } from "../config/mongo";
import { getAdminCollections } from "../database/collections";
import { escapeRegex } from "../utils/escapeRegex";
import { AppError } from "../utils/errors";
import { toIdString } from "../utils/objectId";

/**
 * Mencari sekolah aktif (status: "paid") di DB admin berdasarkan :schoolSlug
 * yang dicocokkan dengan field name (mendukung format nama maupun slug).
 */
function buildSchoolNamePattern(rawSlug: string): RegExp {
  const parts = rawSlug
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => escapeRegex(part));

  return new RegExp(`^${parts.join("[-_\\s]+")}$`, "i");
}

export async function tenantMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawParam = req.params.schoolSlug;
    const schoolSlug = Array.isArray(rawParam) ? rawParam[0] : rawParam;

    if (!schoolSlug || typeof schoolSlug !== "string" || !schoolSlug.trim()) {
      throw new AppError(400, "INVALID_TENANT", "Parameter schoolSlug wajib diisi.");
    }

    const adminDb = await getAdminDb();
    const { schools } = getAdminCollections(adminDb);

    const school = await schools.findOne({
      name: { $regex: buildSchoolNamePattern(schoolSlug) },
      status: "paid",
    });

    if (!school) {
      throw new AppError(404, "TENANT_NOT_FOUND", "Sekolah tidak ditemukan atau tidak aktif.");
    }

    res.locals.school = school;
    res.locals.db = await getTenantDb(toIdString(school._id), school.dbName);
    next();
  } catch (err) {
    next(err);
  }
}
