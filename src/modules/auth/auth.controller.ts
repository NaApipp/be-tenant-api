import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { toIdString } from "../../utils/objectId";
import { sendSuccess } from "../../utils/response";
import {
  FirstLoginChangeInput,
  ForgotPasswordInput,
  LoginInput,
  LogoutInput,
  RefreshInput,
  SetSecurityPinInput,
} from "./auth.schema";
import * as authService from "./auth.service";

function getTenantContext(res: Response) {
  const db = res.locals.db;
  const school = res.locals.school;
  if (!db || !school) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks tenant tidak tersedia.");
  }
  return { db, schoolId: toIdString(school._id), schoolName: school.name };
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, schoolId, schoolName } = getTenantContext(res);
    const result = await authService.login(db, schoolId, schoolName, req.body as LoginInput);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, schoolId } = getTenantContext(res);
    const result = await authService.refresh(db, schoolId, req.body as RefreshInput);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function logoutController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getTenantContext(res);
    const result = await authService.logout(db, req.body as LogoutInput);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function firstLoginChangeController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getTenantContext(res);
    const user = res.locals.user;
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }
    const result = await authService.firstLoginChange(
      db,
      user.sub,
      req.body as FirstLoginChangeInput
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function meController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, schoolName } = getTenantContext(res);
    const user = res.locals.user;
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }
    const result = await authService.getMe(db, user.sub, schoolName);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function setSecurityPinController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getTenantContext(res);
    const user = res.locals.user;
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }
    const result = await authService.setSecurityPin(
      db,
      user.sub,
      req.body as SetSecurityPinInput
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function forgotPasswordController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db } = getTenantContext(res);
    const result = await authService.forgotPassword(db, req.body as ForgotPasswordInput);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
