import { Db, Filter, WithId } from "mongodb";
import { SchoolDoc, getAdminCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listSchoolsFromAdminDb(
  adminDb: Db,
  params: {
    page: number;
    limit: number;
    search?: string;
    status: string;
  }
): Promise<{ items: WithId<SchoolDoc>[]; total: number }> {
  const { schools } = getAdminCollections(adminDb);
  const filter: Filter<SchoolDoc> = {};

  if (params.status !== "all") {
    filter.status = params.status;
  }

  if (params.search) {
    filter.name = { $regex: escapeRegex(params.search), $options: "i" };
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    schools
      .find(filter, { projection: { _id: 1, name: 1, dbName: 1, status: 1 } })
      .sort({ name: 1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    schools.countDocuments(filter),
  ]);

  return { items, total };
}
