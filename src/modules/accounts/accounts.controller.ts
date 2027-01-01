import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  BulkAccountsInput,
  CreateTuAdminInput,
  ListAccountsQuery,
  ResetAccountPasswordInput,
  UpdateAccountInput,
} from "./accounts.schema";
import * as accountsService from "./accounts.service";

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

function getSuperServiceContext(res: Response) {
  const db = res.locals.db;
  const superUser = res.locals.superServiceUser;
  if (!db) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks database tenant tidak tersedia.");
  }
  if (!superUser) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login sebagai super_service.");
  }
  return { db, actorId: superUser._id };
}

export async function createTuAdminController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, actorId } = getSuperServiceContext(res);
    const created = await accountsService.createTuAdminAccount(
      db,
      actorId,
      req.body as CreateTuAdminInput
    );
    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getContext(res);
    const query = res.locals.validatedQuery as ListAccountsQuery;
    const { items, meta } = await accountsService.getAllAccounts(db, query);
    sendSuccess(res, items, 200, meta);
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
    const updated = await accountsService.editAccount(
      db,
      userId,
      params.id,
      req.body as UpdateAccountInput
    );
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function bulkController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await accountsService.bulkActionAccounts(
      db,
      userId,
      req.body as BulkAccountsInput
    );
    sendSuccess(res, result);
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
    const result = await accountsService.removeAccount(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function resetPasswordController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const params = res.locals.validatedParams as { id: string };
    const result = await accountsService.resetAccountPassword(
      db,
      userId,
      params.id,
      (req.body ?? {}) as ResetAccountPasswordInput
    );
    sendSuccess(res, result);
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
    const result = await accountsService.removeAccount(db, userId, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
