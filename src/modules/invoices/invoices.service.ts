import { Db, ObjectId, WithId } from "mongodb";
import { InvoiceDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  findInvoiceByIdForSchool,
  listInvoicesBySchool,
} from "./invoices.repository";
import { ListInvoicesQuery } from "./invoices.schema";

function formatInvoice(doc: WithId<InvoiceDoc>) {
  const { _id, schoolId, ...rest } = doc;
  return {
    id: _id.toHexString(),
    schoolId: schoolId.toHexString(),
    ...rest,
  };
}

export async function getSchoolInvoices(
  adminDb: Db,
  schoolId: ObjectId,
  query: ListInvoicesQuery
) {
  const { items, total } = await listInvoicesBySchool(adminDb, schoolId, query);
  return {
    items: items.map(formatInvoice),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getSchoolInvoiceById(
  adminDb: Db,
  schoolId: ObjectId,
  idParam: string
) {
  const invoiceId = parseObjectId(idParam, "id");
  const invoice = await findInvoiceByIdForSchool(adminDb, schoolId, invoiceId);
  if (!invoice) {
    throw new AppError(404, "INVOICE_NOT_FOUND", "Invois tidak ditemukan.");
  }
  return formatInvoice(invoice);
}
