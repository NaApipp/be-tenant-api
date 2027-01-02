import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  NotifyAnnouncementInput,
  UpdateAnnouncementInput,
} from "./announcements.schema";
import * as announcementsService from "./announcements.service";

function getContext(res: Response) {
  const db = res.locals.db;
  const user = res.locals.user;
  if (!db) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
  }
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  return { db, userId: user.sub, role: user.role };
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const query = res.locals.validatedQuery as ListAnnouncementsQuery;
    const { items, meta } = await announcementsService.getAllAnnouncements(
      db,
      { userIdHex: userId, role },
      query
    );
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function targetsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const targets = await announcementsService.getAnnouncementTargets(db, {
      userIdHex: userId,
      role,
    });
    sendSuccess(res, targets);
  } catch (err) {
    next(err);
  }
}

export async function createController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const created = await announcementsService.addAnnouncement(
      db,
      { userIdHex: userId, role },
      req.body as CreateAnnouncementInput
    );
    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await announcementsService.editAnnouncement(
      db,
      userId,
      params.id,
      req.body as UpdateAnnouncementInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function deleteController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await announcementsService.removeAnnouncement(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function detailController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const detail = await announcementsService.getAnnouncementDetail(db, params.id);
    sendSuccess(res, detail);
  } catch (err) {
    next(err);
  }
}

export async function publishController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await announcementsService.changeAnnouncementStatus(
      db,
      userId,
      params.id,
      "published"
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function archiveController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await announcementsService.changeAnnouncementStatus(
      db,
      userId,
      params.id,
      "archived"
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function notifyController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const body = (req.body ?? {}) as NotifyAnnouncementInput;
    const result = await announcementsService.notifyAnnouncement(
      db,
      userId,
      params.id,
      body?.channels ?? ["in_app"]
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
