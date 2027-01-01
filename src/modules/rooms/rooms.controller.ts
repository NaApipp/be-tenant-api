import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { CreateRoomInput, ListRoomsQuery, UpdateRoomInput } from "./rooms.schema";
import * as roomsService from "./rooms.service";

function getDb(res: Response) {
  const db = res.locals.db;
  if (!db) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
  }
  return db;
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = getDb(res);
    const query = res.locals.validatedQuery as ListRoomsQuery;
    const { items, meta } = await roomsService.getAllRooms(db, query);
    sendSuccess(res, items, 200, meta);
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
    const db = getDb(res);
    const created = await roomsService.addRoom(db, req.body as CreateRoomInput);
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
    const db = getDb(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await roomsService.editRoom(db, params.id, req.body as UpdateRoomInput);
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
    const db = getDb(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await roomsService.removeRoom(db, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
