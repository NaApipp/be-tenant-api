import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AnnouncementDoc,
  UserRole,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface AnnouncementListFilter {
  targetRole?: UserRole;
  search?: string;
}

export async function listAnnouncements(
  db: Db,
  filterParams: AnnouncementListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<AnnouncementDoc>[]; total: number }> {
  const { announcements } = getTenantCollections(db);
  const filter: Filter<AnnouncementDoc> = {};

  if (filterParams.targetRole) {
    filter.targetRoles = filterParams.targetRole;
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    filter.$or = [
      { title: { $regex: safe, $options: "i" } },
      { content: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    announcements
      .find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    announcements.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findAnnouncementById(
  db: Db,
  id: ObjectId
): Promise<WithId<AnnouncementDoc> | null> {
  const { announcements } = getTenantCollections(db);
  return announcements.findOne({ _id: id });
}

export async function createAnnouncement(
  db: Db,
  doc: Omit<AnnouncementDoc, "_id">
): Promise<WithId<AnnouncementDoc>> {
  const { announcements } = getTenantCollections(db);
  const result = await announcements.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateAnnouncementById(
  db: Db,
  id: ObjectId,
  setFields: Partial<
    Pick<AnnouncementDoc, "title" | "content" | "targetRoles" | "publishedAt">
  >
): Promise<WithId<AnnouncementDoc> | null> {
  const { announcements } = getTenantCollections(db);
  return announcements.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteAnnouncementById(db: Db, id: ObjectId): Promise<boolean> {
  const { announcements } = getTenantCollections(db);
  const result = await announcements.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function createAuditLog(
  db: Db,
  userId: ObjectId,
  action: string,
  target: string
): Promise<void> {
  const { auditLogs } = getTenantCollections(db);
  await auditLogs.insertOne({
    userId,
    action,
    target,
    createdAt: new Date(),
  });
}
