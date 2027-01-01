import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { UpsertScheduleSettingsInput } from "./schedule-settings.schema";
import {
  getScheduleSettings,
  saveScheduleSettings,
} from "./schedule-settings.service";

export async function getScheduleSettingsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    if (!db) {
      throw new AppError(
        500,
        "TENANT_CONTEXT_MISSING",
        "Konteks database tenant tidak tersedia."
      );
    }

    const data = await getScheduleSettings(db);
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function upsertScheduleSettingsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    const user = res.locals.user;
    if (!db || !user) {
      throw new AppError(
        500,
        "TENANT_CONTEXT_MISSING",
        "Konteks tenant atau user tidak tersedia."
      );
    }

    const payload = req.body as UpsertScheduleSettingsInput;
    const data = await saveScheduleSettings(db, user.sub, payload);
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}
