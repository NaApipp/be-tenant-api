import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  GetAlumniCertificateQuery,
  GraduateStudentInput,
  ListAlumniQuery,
  PrintAlumniCertificateBody,
  PrintAlumniCertificateQuery,
  UpdateAlumniInput,
} from "./alumni.schema";
import * as alumniService from "./alumni.service";

function getContext(res: Response) {
  const db = res.locals.db;
  const user = res.locals.user;
  const school = res.locals.school;
  if (!db || !school) {
    throw new AppError(
      500,
      "TENANT_CONTEXT_MISSING",
      "Konteks database tenant tidak tersedia."
    );
  }
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  return { db, userId: user.sub, school };
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const query = res.locals.validatedQuery as ListAlumniQuery;
    const { items, meta } = await alumniService.getAllAlumni(db, query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function graduateController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const created = await alumniService.graduateStudent(
      db,
      userId,
      req.body as GraduateStudentInput
    );
    sendSuccess(res, created, 201);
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
    const params = res.locals.validatedParams as { studentId: string };
    const detail = await alumniService.getAlumniDetail(db, params.studentId);
    sendSuccess(res, detail);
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
    const params = res.locals.validatedParams as { studentId: string };
    const updated = await alumniService.editAlumni(
      db,
      userId,
      params.studentId,
      req.body as UpdateAlumniInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function certificateController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school } = getContext(res);
    const params = res.locals.validatedParams as { studentId: string };
    const query = res.locals.validatedQuery as GetAlumniCertificateQuery;
    const cert = await alumniService.getAlumniCertificate(
      db,
      school,
      params.studentId,
      query
    );
    sendSuccess(res, cert);
  } catch (err) {
    next(err);
  }
}

export async function printController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, school } = getContext(res);
    const params = res.locals.validatedParams as { studentId: string };
    const query = res.locals.validatedQuery as PrintAlumniCertificateQuery | undefined;
    const body = req.body as PrintAlumniCertificateBody | undefined;
    const type = body?.type ?? query?.type ?? "skl";
    const cert = await alumniService.printAlumniCertificate(
      db,
      userId,
      school,
      params.studentId,
      { type }
    );
    sendSuccess(res, cert);
  } catch (err) {
    next(err);
  }
}
