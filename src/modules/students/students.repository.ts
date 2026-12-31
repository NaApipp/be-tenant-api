import { Db, Filter, ObjectId, WithId } from "mongodb";
import { StudentDoc, UserDoc, UserStatus, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listStudents(
  db: Db,
  params: { page: number; limit: number; search?: string; status?: UserStatus }
): Promise<{ items: WithId<StudentDoc>[]; total: number }> {
  const { students } = getTenantCollections(db);
  const filter: Filter<StudentDoc> = {};

  if (params.status) {
    filter.status = params.status;
  }

  if (params.search) {
    const safe = escapeRegex(params.search);
    filter.$or = [
      { name: { $regex: safe, $options: "i" } },
      { nisn: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    students.find(filter).sort({ name: 1 }).skip(skip).limit(params.limit).toArray(),
    students.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findStudentById(
  db: Db,
  id: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ _id: id });
}

export async function findStudentByNisn(
  db: Db,
  nisn: string
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ nisn });
}

export async function findUserByIdentifier(
  db: Db,
  identifier: string
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  return users.findOne({ identifier });
}

export async function createUser(
  db: Db,
  doc: Omit<UserDoc, "_id">
): Promise<WithId<UserDoc>> {
  const { users } = getTenantCollections(db);
  const result = await users.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateUserById(
  db: Db,
  userId: ObjectId,
  setFields: Partial<Pick<UserDoc, "identifier" | "passwordHash" | "status">>
): Promise<void> {
  const { users } = getTenantCollections(db);
  await users.updateOne(
    { _id: userId },
    { $set: { ...setFields, updatedAt: new Date() } }
  );
}

export async function deleteTokensByUserId(db: Db, userId: ObjectId): Promise<void> {
  const { authTokens } = getTenantCollections(db);
  await authTokens.deleteMany({ userId });
}

export async function deleteUserById(db: Db, userId: ObjectId): Promise<void> {
  const { users, authTokens } = getTenantCollections(db);
  await Promise.all([
    authTokens.deleteMany({ userId }),
    users.deleteOne({ _id: userId }),
  ]);
}

export async function createStudent(
  db: Db,
  doc: Omit<StudentDoc, "_id">
): Promise<WithId<StudentDoc>> {
  const { students } = getTenantCollections(db);
  const result = await students.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateStudentById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<StudentDoc, "nisn" | "name" | "gender" | "status" | "tanggal_lahir" | "pasFoto">>
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function hasEnrollmentsForStudent(db: Db, studentId: ObjectId): Promise<boolean> {
  const { enrollments } = getTenantCollections(db);
  const ref = await enrollments.findOne({ studentId }, { projection: { _id: 1 } });
  return Boolean(ref);
}

export async function deleteStudentById(db: Db, id: ObjectId): Promise<boolean> {
  const { students } = getTenantCollections(db);
  const result = await students.deleteOne({ _id: id });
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
