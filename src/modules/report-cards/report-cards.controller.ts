import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  HomeroomForwardInput,
  HomeroomSubmissionsQuery,
  HomeroomValidateInput,
  ListReportCardsQuery,
  MyReportCardsQuery,
  PrintClassReportCardsInput,
  SubmitSubjectGradesInput,
} from "./report-cards.schema";
import * as reportCardsService from "./report-cards.service";

function getContext(res: Response) {
  const db = res.locals.db;
  const user = res.locals.user;
  const school = res.locals.school;
  if (!db) {
    throw new AppError(
      500,
      "TENANT_CONTEXT_MISSING",
      "Konteks database tenant tidak tersedia."
    );
  }
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  return { db, userId: user.sub, role: user.role, school };
}

export async function submitSubjectController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await reportCardsService.submitSubjectGrades(
      db,
      userId,
      req.body as SubmitSubjectGradesInput
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function homeroomSubmissionsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const query = res.locals.validatedQuery as HomeroomSubmissionsQuery;
    const result = await reportCardsService.getHomeroomSubmissions(
      db,
      userId,
      query
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function homeroomValidateController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await reportCardsService.validateHomeroomReportCards(
      db,
      userId,
      req.body as HomeroomValidateInput
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}

export async function homeroomForwardController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId } = getContext(res);
    const result = await reportCardsService.forwardHomeroomToTu(
      db,
      userId,
      req.body as HomeroomForwardInput
    );
    sendSuccess(res, result, 200);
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
    const { db, userId, role } = getContext(res);
    const query = res.locals.validatedQuery as ListReportCardsQuery;
    const { items, meta } = await reportCardsService.getAllReportCards(
      db,
      { userIdHex: userId, role },
      query
    );
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function myReportCardsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, school } = getContext(res);
    const query = res.locals.validatedQuery as MyReportCardsQuery;
    const items = await reportCardsService.getMyReportCards(
      db,
      userId,
      query,
      school
    );
    sendSuccess(res, items, 200);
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
    const { db, userId, role, school } = getContext(res);
    const { id } = res.locals.validatedParams as { id: string };
    const item = await reportCardsService.getReportCardDetail(
      db,
      { userIdHex: userId, role },
      id,
      school
    );
    sendSuccess(res, item, 200);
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
    const { db, userId, school } = getContext(res);
    const { id } = res.locals.validatedParams as { id: string };
    const item = await reportCardsService.printReportCardByTu(
      db,
      userId,
      id,
      school
    );
    sendSuccess(res, item, 200);
  } catch (err) {
    next(err);
  }
}

export async function printClassController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, userId, school } = getContext(res);
    const { classId } = res.locals.validatedParams as { classId: string };
    const result = await reportCardsService.printClassReportCardsByTu(
      db,
      userId,
      classId,
      req.body as PrintClassReportCardsInput | undefined,
      school
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}
