import { Db, Filter, ObjectId, WithId } from "mongodb";
import { TeacherDoc, UserDoc, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listTeachers(
  db: Db,
  params: { page: number; limit: number; search?: string }
): Promise<{ items: WithId<TeacherDoc>[]; total: number }> {
  const { teachers } = getTenantCollections(db);
  const filter: Filter<TeacherDoc> = {};

  if (params.search) {
    const safe = escapeRegex(params.search);
    filter.$or = [
      { name: { $regex: safe, $options: "i" } },
      { nip: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    teachers.find(filter).sort({ name: 1 }).skip(skip).limit(params.limit).toArray(),
    teachers.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findTeacherById(
  db: Db,
  id: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ _id: id });
}

export async function findTeacherByNip(
  db: Db,
  nip: string
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ nip });
}

export async function findUserById(
  db: Db,
  userId: ObjectId
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  return users.findOne({ _id: userId });
}

export async function findUsersByIds(
  db: Db,
  userIds: ObjectId[]
): Promise<WithId<UserDoc>[]> {
  if (userIds.length === 0) return [];
  const { users } = getTenantCollections(db);
  return users.find({ _id: { $in: userIds } }).toArray();
}

export async function findUserByIdentifierOrEmail(
  db: Db,
  identifier: string,
  email?: string
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  const conditions: Filter<UserDoc>[] = [{ identifier }];
  if (email) {
    conditions.push({ email });
  }
  return users.findOne({ $or: conditions });
}

export async function countSubjectsByIds(db: Db, ids: ObjectId[]): Promise<number> {
  if (ids.length === 0) return 0;
  const { subjects } = getTenantCollections(db);
  return subjects.countDocuments({ _id: { $in: ids } });
}

export async function createUser(
  db: Db,
  doc: Omit<UserDoc, "_id">
): Promise<WithId<UserDoc>> {
  const { users } = getTenantCollections(db);
  const result = await users.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function deleteUserById(db: Db, userId: ObjectId): Promise<void> {
  const { users, authTokens } = getTenantCollections(db);
  await Promise.all([
    authTokens.deleteMany({ userId }),
    users.deleteOne({ _id: userId }),
  ]);
}

export async function updateUserById(
  db: Db,
  userId: ObjectId,
  setFields: Partial<Pick<UserDoc, "identifier" | "email" | "passwordHash">>,
  unsetEmail?: boolean
): Promise<void> {
  const { users } = getTenantCollections(db);
  const update: {
    $set: Partial<UserDoc>;
    $unset?: { email: "" };
  } = {
    $set: { ...setFields, updatedAt: new Date() },
  };
  if (unsetEmail) {
    update.$unset = { email: "" };
  }
  await users.updateOne({ _id: userId }, update);
}

export async function createTeacher(
  db: Db,
  doc: Omit<TeacherDoc, "_id">
): Promise<WithId<TeacherDoc>> {
  const { teachers } = getTenantCollections(db);
  const result = await teachers.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateTeacherById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<TeacherDoc, "nip" | "name" | "subjectIds" | "tanggal_lahir">>,
  unsetNip?: boolean
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  const update: {
    $set: Partial<TeacherDoc>;
    $unset?: { nip: "" };
  } = {
    $set: { ...setFields, updatedAt: new Date() },
  };
  if (unsetNip) {
    update.$unset = { nip: "" };
  }
  return teachers.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
}

export async function isTeacherHomeroom(db: Db, id: ObjectId): Promise<boolean> {
  const { classes } = getTenantCollections(db);
  const ref = await classes.findOne({ homeroomTeacherId: id }, { projection: { _id: 1 } });
  return Boolean(ref);
}

export async function deleteTeacherById(db: Db, id: ObjectId): Promise<boolean> {
  const { teachers } = getTenantCollections(db);
  const result = await teachers.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function listAllSubjects(db: Db) {
  const { subjects } = getTenantCollections(db);
  return subjects.find({}).toArray();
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
