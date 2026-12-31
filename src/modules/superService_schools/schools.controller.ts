import { NextFunction, Request, Response } from "express";
import { getAdminDb } from "../../config/mongo";
import { sendSuccess } from "../../utils/response";
import { ListSuperServiceSchoolsQuery } from "./schools.schema";
import * as schoolsService from "./schools.service";

export async function listSchoolsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminDb = await getAdminDb();
    const query = res.locals.validatedQuery as ListSuperServiceSchoolsQuery;
    const { items, meta } = await schoolsService.getSuperServiceSchools(adminDb, query);
    sendSuccess(res, items, 200, meta);
  } catch (err) {
    next(err);
  }
}
