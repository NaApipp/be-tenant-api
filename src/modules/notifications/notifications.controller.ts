import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { ListNotificationsQuery } from "./notifications.schema";
import * as notificationsService from "./notifications.service";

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
  return { db, userId: user.sub };
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const query = res.locals.validatedQuery as ListNotificationsQuery;
    const result = await notificationsService.getMyNotifications(db, userId, query);
    sendSuccess(res, result.items, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

export async function unreadCountController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await notificationsService.getMyUnreadCount(db, userId);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function readController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const { id } = res.locals.validatedParams as { id: string };
    const result = await notificationsService.readNotification(db, userId, id);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function readAllController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await notificationsService.readAllNotifications(db, userId);
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}
