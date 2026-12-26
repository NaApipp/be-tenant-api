import { Request, Response, NextFunction } from "express";
import { getAdminDb } from "../../config/mongo";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { ListInvoicesQuery } from "./invoices.schema";
import * as invoicesService from "./invoices.service";

function getSchoolId(res: Response) {
  const school = res.locals.school;
  if (!school) {
    throw new AppError(500, "TENANT_CONTEXT_MISSING", "Konteks sekolah tidak tersedia.");
  }
  return school._id;
}

export async function listController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const schoolId = getSchoolId(res);
    const adminDb = await getAdminDb();
    const query = res.locals.validatedQuery as ListInvoicesQuery;
    const { items, meta } = await invoicesService.getSchoolInvoices(
      adminDb,
      schoolId,
      query
    );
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
    const schoolId = getSchoolId(res);
    const adminDb = await getAdminDb();
    const params = res.locals.validatedParams as { id: string };
    const invoice = await invoicesService.getSchoolInvoiceById(
      adminDb,
      schoolId,
      params.id
    );
    sendSuccess(res, invoice);
  } catch (err) {
    next(err);
  }
}
