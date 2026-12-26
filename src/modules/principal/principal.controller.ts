import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { DashboardSummaryQuery } from "./principal.schema";
import * as principalService from "./principal.service";

export async function dashboardSummaryController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    if (!db) {
      throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
    }

    const query = res.locals.validatedQuery as DashboardSummaryQuery;
    const summary = await principalService.getDashboardSummary(db, query);
    sendSuccess(res, summary);
  } catch (err) {
    next(err);
  }
}
