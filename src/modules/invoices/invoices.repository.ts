import { Db, Filter, ObjectId, WithId } from "mongodb";
import { InvoiceDoc, getAdminCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

/**
 * Seluruh query invoices wajib menyertakan schoolId dari konteks tenant
 * dan hanya melakukan operasi baca pada DB admin service.
 */
export async function listInvoicesBySchool(
  adminDb: Db,
  schoolId: ObjectId,
  params: { page: number; limit: number; search?: string; status?: string }
): Promise<{ items: WithId<InvoiceDoc>[]; total: number }> {
  const { invoices } = getAdminCollections(adminDb);
  const filter: Filter<InvoiceDoc> = { schoolId };

  if (params.status) {
    filter.status = params.status;
  }

  if (params.search) {
    const safe = escapeRegex(params.search);
    filter.$or = [
      { invoiceNumber: { $regex: safe, $options: "i" } },
      { description: { $regex: safe, $options: "i" } },
      { status: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    invoices
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    invoices.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findInvoiceByIdForSchool(
  adminDb: Db,
  schoolId: ObjectId,
  invoiceId: ObjectId
): Promise<WithId<InvoiceDoc> | null> {
  const { invoices } = getAdminCollections(adminDb);
  return invoices.findOne({ _id: invoiceId, schoolId });
}
