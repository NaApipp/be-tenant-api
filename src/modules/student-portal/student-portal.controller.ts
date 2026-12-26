import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import * as studentPortalService from "./student-portal.service";

export async function getPortalController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    const user = res.locals.user;
    if (!db) {
      throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
    }
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const portalData = await studentPortalService.getStudentPortalData(db, user.sub);
    sendSuccess(res, portalData);
  } catch (err) {
    next(err);
  }
}
