import { Db, Filter, ObjectId, WithId } from "mongodb";
import { SubjectDoc, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listSubjects(
  db: Db,
  params: { page: number; limit: number; search?: string }
): Promise<{ items: WithId<SubjectDoc>[]; total: number }> {
  const { subjects } = getTenantCollections(db);
  const filter: Filter<SubjectDoc> = {};

  if (params.search) {
    const safe = escapeRegex(params.search);
    filter.$or = [
      { code: { $regex: safe, $options: "i" } },
      { name: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    subjects.find(filter).sort({ code: 1 }).skip(skip).limit(params.limit).toArray(),
    subjects.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findSubjectById(
  db: Db,
  id: ObjectId
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOne({ _id: id });
}

export async function findSubjectByCode(
  db: Db,
  code: string
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOne({ code });
}

export async function createSubject(
  db: Db,
  doc: Omit<SubjectDoc, "_id">
): Promise<WithId<SubjectDoc>> {
  const { subjects } = getTenantCollections(db);
  const result = await subjects.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateSubjectById(
  db: Db,
  id: ObjectId,
  updates: Partial<Pick<SubjectDoc, "code" | "name">>
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOneAndUpdate(
    { _id: id },
    { $set: { ...updates, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function isSubjectUsedByTeacher(db: Db, id: ObjectId): Promise<boolean> {
  const { teachers } = getTenantCollections(db);
  const ref = await teachers.findOne({ subjectIds: id }, { projection: { _id: 1 } });
  return Boolean(ref);
}

export async function deleteSubjectById(db: Db, id: ObjectId): Promise<boolean> {
  const { subjects } = getTenantCollections(db);
  const result = await subjects.deleteOne({ _id: id });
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
