import { Request, Response, NextFunction } from "express";
import { UserRole } from "../database/collections";
import { AppError } from "../utils/errors";

export function requireRole(...allowedRoles: UserRole[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const user = res.locals.user;
    if (!user) {
      next(new AppError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu."));
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      next(new AppError(403, "FORBIDDEN", "Anda tidak memiliki hak akses untuk resource ini."));
      return;
    }

    next();
  };
}
