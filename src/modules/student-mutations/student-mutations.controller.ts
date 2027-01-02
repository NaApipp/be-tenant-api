import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  CreateStudentMutationInput,
  ListStudentMutationsQuery,
  UpdateStudentMutationInput,
  UpdateStudentMutationStatusInput,
} from "./student-mutations.schema";
import * as mutationsService from "./student-mutations.service";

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
    const query = res.locals.validatedQuery as ListStudentMutationsQuery;
    const { items, meta } = await mutationsService.getAllStudentMutations(db, query);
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
    const created = await mutationsService.addStudentMutation(
      db,
      userId,
      req.body as CreateStudentMutationInput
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
    const { db } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await mutationsService.editStudentMutation(
      db,
      params.id,
      req.body as UpdateStudentMutationInput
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
    const { db } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await mutationsService.removeStudentMutation(db, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function updateStatusController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const updated = await mutationsService.changeStudentMutationStatus(
      db,
      userId,
      params.id,
      req.body as UpdateStudentMutationStatusInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function printController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const data = await mutationsService.getStudentMutationPrintData(
      db,
      params.id,
      res.locals.school
    );
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}
