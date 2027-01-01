import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { PublicScheduleQuery } from "./public.schema";
import * as publicService from "./public.service";

export async function publicScheduleController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    if (!db) {
      throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
    }

    const query = res.locals.validatedQuery as PublicScheduleQuery;
    const { items, meta } = await publicService.getPublicSchedule(db, query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function publicSchoolProfileController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    if (!db) {
      throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
    }

    const data = await publicService.getPublicSchoolProfile(db, res.locals.school);
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}
