import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  BulkUpsertAttendanceInput,
  ExportAttendancesQuery,
  ListAttendancesQuery,
  UpdateAttendanceInput,
} from "./attendances.schema";
import * as attendancesService from "./attendances.service";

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
    const query = res.locals.validatedQuery as ListAttendancesQuery;
    const { items, meta } = await attendancesService.getAllAttendances(
      db,
      { userIdHex: userId, role },
      query
    );
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function exportController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const query = res.locals.validatedQuery as ExportAttendancesQuery;
    const { buffer, filename, contentType } =
      await attendancesService.exportAttendancesFile(
        db,
        { userIdHex: userId, role },
        query
      );

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function bulkUpsertController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const result = await attendancesService.recordClassAttendances(
      db,
      { userIdHex: userId, role },
      req.body as BulkUpsertAttendanceInput
    );
    sendSuccess(res, result, 200);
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
    const { db, userId, role } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await attendancesService.editAttendance(
      db,
      { userIdHex: userId, role },
      params.id,
      req.body as UpdateAttendanceInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}
