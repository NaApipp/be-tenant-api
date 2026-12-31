import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  BulkCreateStudentsInput,
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from "./students.schema";
import * as studentsService from "./students.service";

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
    const { db } = getContext(res);
    const query = res.locals.validatedQuery as ListStudentsQuery;
    const { items, meta } = await studentsService.getAllStudents(db, query);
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
    const student = await studentsService.getStudentById(db, params.id);
    sendSuccess(res, student);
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
    const created = await studentsService.addStudent(
      db,
      userId,
      req.body as CreateStudentInput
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
    const updated = await studentsService.editStudent(
      db,
      userId,
      params.id,
      req.body as UpdateStudentInput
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
    const result = await studentsService.removeStudent(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function uploadPhotoController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, role } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    if (!req.file) {
      throw new AppError(
        400,
        "FILE_REQUIRED",
        "File pas foto siswa wajib diunggah pada field 'pasFoto', 'photo', 'foto', atau 'file'."
      );
    }
    const result = await studentsService.updateStudentPhoto(
      db,
      userId,
      role,
      params.id,
      req.file
    );
    sendSuccess(res, result, 200);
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
    const body = req.body as BulkCreateStudentsInput;
    const result = await studentsService.bulkImportStudentsFromJson(
      db,
      userId,
      body.students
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
    const result = await studentsService.importStudentsFromExcel(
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
    const buffer = studentsService.generateStudentsExcelTemplate();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="template_import_siswa.xlsx"'
    );
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}
