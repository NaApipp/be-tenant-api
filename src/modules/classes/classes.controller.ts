import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  AddClassStudentsInput,
  CreateClassInput,
  ListClassesQuery,
  ListClassStudentsQuery,
  SetHomeroomInput,
  UpdateClassInput,
} from "./classes.schema";
import * as classesService from "./classes.service";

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
    const query = res.locals.validatedQuery as ListClassesQuery;
    const { items, meta } = await classesService.getAllClasses(
      db,
      { userIdHex: userId, role },
      query
    );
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
    const { db, userId } = getContext(res);
    const created = await classesService.addClass(
      db,
      userId,
      req.body as CreateClassInput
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
    const updated = await classesService.editClass(
      db,
      userId,
      params.id,
      req.body as UpdateClassInput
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
    const result = await classesService.removeClass(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function setHomeroomController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await classesService.assignHomeroomTeacher(
      db,
      userId,
      params.id,
      req.body as SetHomeroomInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function listStudentsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const query = res.locals.validatedQuery as ListClassStudentsQuery;
    const { items, meta } = await classesService.getClassStudents(
      db,
      { userIdHex: userId, role },
      params.id,
      query
    );
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function addStudentsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await classesService.enrollStudentsToClass(
      db,
      userId,
      params.id,
      req.body as AddClassStudentsInput
    );
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}
