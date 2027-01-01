import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { BatchPromotionInput } from "./promotions.schema";
import { executeBatchPromotion } from "./promotions.service";

export async function batchPromotionController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const db = res.locals.db;
    const user = res.locals.user;
    if (!db || !user) {
      throw new AppError(
        500,
        "TENANT_CONTEXT_MISSING",
        "Konteks database tenant atau user tidak tersedia."
      );
    }

    const result = await executeBatchPromotion(
      db,
      user.sub,
      req.body as BatchPromotionInput
    );
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
}
