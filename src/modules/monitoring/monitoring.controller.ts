import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  MonitoringOverviewQuery,
  MonitoringSubjectScoresQuery,
  SendMonitoringRemindersInput,
} from "./monitoring.schema";
import * as monitoringService from "./monitoring.service";

function getContext(res: Response) {
  const db = res.locals.db;
  const user = res.locals.user;
  if (!db) {
    throw new AppError(
      500,
      "TENANT_CONTEXT_MISSING",
      "Konteks database tenant tidak tersedia."
    );
  }
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  return { db, user };
}

export async function getAssessmentMonitoringController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const data = await monitoringService.getAssessmentMonitoringOverview(
      db,
      req.query as MonitoringOverviewQuery
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function getMonitoringSubjectScoresController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const data = await monitoringService.getMonitoringSubjectScores(
      db,
      String(req.params.classId),
      String(req.params.subjectId),
      req.query as MonitoringSubjectScoresQuery
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function sendAssessmentRemindersController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, user } = getContext(res);
    const data = await monitoringService.sendAssessmentReminders(
      db,
      user.sub,
      req.body as SendMonitoringRemindersInput
    );
    sendSuccess(res, data, 201);
  } catch (err) {
    next(err);
  }
}
