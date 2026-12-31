import { Db, WithId } from "mongodb";
import { SchoolDoc } from "../../database/collections";
import { toIdString } from "../../utils/objectId";
import { listSchoolsFromAdminDb } from "./schools.repository";
import { ListSuperServiceSchoolsQuery } from "./schools.schema";

function toSchoolSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .join("-");
}

function formatSchool(doc: WithId<SchoolDoc>) {
  return {
    id: toIdString(doc._id),
    name: doc.name,
    schoolSlug: toSchoolSlug(doc.name),
    status: doc.status,
    dbName: doc.dbName ?? null,
  };
}

export async function getSuperServiceSchools(
  adminDb: Db,
  query: ListSuperServiceSchoolsQuery
) {
  const { items, total } = await listSchoolsFromAdminDb(adminDb, query);
  return {
    items: items.map(formatSchool),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}
