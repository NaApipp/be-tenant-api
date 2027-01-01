import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  CreateExpenseInput,
  ListExpensesQuery,
  UpdateExpenseInput,
} from "./expenses.schema";
import * as expensesService from "./expenses.service";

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
    const query = res.locals.validatedQuery as ListExpensesQuery;
    const { items, meta } = await expensesService.getAllExpenses(db, query);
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
    const data = await expensesService.getExpenseDetail(db, params.id);
    sendSuccess(res, data);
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
    const created = await expensesService.addExpense(
      db,
      userId,
      req.body as CreateExpenseInput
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
    const updated = await expensesService.editExpense(
      db,
      params.id,
      req.body as UpdateExpenseInput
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
    const result = await expensesService.removeExpense(db, params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
