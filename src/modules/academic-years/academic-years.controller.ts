import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  CreateAcademicYearInput,
  ListAcademicYearsQuery,
  UpdateAcademicYearInput,
} from "./academic-years.schema";
import * as academicYearsService from "./academic-years.service";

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
    const { db, role } = getContext(res);
    const query = res.locals.validatedQuery as ListAcademicYearsQuery;
    const effectiveQuery =
      role === "teacher" && typeof query.isActive !== "boolean"
        ? { ...query, isActive: true }
        : query;
    const { items, meta } = await academicYearsService.getAllAcademicYears(
      db,
      effectiveQuery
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
    const created = await academicYearsService.addAcademicYear(
      db,
      userId,
      req.body as CreateAcademicYearInput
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
    const updated = await academicYearsService.editAcademicYear(
      db,
      userId,
      params.id,
      req.body as UpdateAcademicYearInput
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
    const result = await academicYearsService.removeAcademicYear(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
