import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  BulkCreateTeachersInput,
  CreateTeacherInput,
  ListTeachersQuery,
  UpdateTeacherInput,
} from "./teachers.schema";
import * as teachersService from "./teachers.service";

function getContext(res: Response) {
  const db = res.locals.db;
  const user = res.locals.user;
  if (!db) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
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
    const { db } = getContext(res);
    const query = res.locals.validatedQuery as ListTeachersQuery;
    const { items, meta } = await teachersService.getAllTeachers(db, query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function getByIdController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const teacher = await teachersService.getTeacherById(db, params.id);
    sendSuccess(res, teacher);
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
    const created = await teachersService.addTeacher(
      db,
      userId,
      req.body as CreateTeacherInput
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
    const updated = await teachersService.editTeacher(
      db,
      userId,
      params.id,
      req.body as UpdateTeacherInput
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
    const result = await teachersService.removeTeacher(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function bulkCreateController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const body = req.body as BulkCreateTeachersInput;
    const result = await teachersService.bulkImportTeachersFromJson(
      db,
      userId,
      body.teachers
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function importExcelController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    if (!req.file) {
      throw new AppError(400, "FILE_REQUIRED", "File Excel/CSV wajib diunggah pada field 'file'.");
    }
    const result = await teachersService.importTeachersFromExcel(
      db,
      userId,
      req.file.buffer
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function downloadTemplateController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const buffer = teachersService.generateTeachersExcelTemplate();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="template_import_guru.xlsx"'
    );
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}
