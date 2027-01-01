import { Db, Filter, ObjectId, WithId } from "mongodb";
import { UserDoc, UserRole, UserStatus, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listAccounts(
  db: Db,
  params: {
    page: number;
    limit: number;
    search?: string;
    role?: UserRole;
    status?: UserStatus;
  }
): Promise<{ items: WithId<UserDoc>[]; total: number }> {
  const { users } = getTenantCollections(db);
  const filter: Filter<UserDoc> = {};

  if (params.role) filter.role = params.role;
  if (params.status) filter.status = params.status;

  if (params.search) {
    const safe = escapeRegex(params.search);
    filter.$or = [
      { identifier: { $regex: safe, $options: "i" } },
      { name: { $regex: safe, $options: "i" } },
      { email: { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    users
      .find(filter, { projection: { passwordHash: 0, securityPinHash: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    users.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findAccountById(
  db: Db,
  id: ObjectId
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  return users.findOne({ _id: id });
}

export async function findAccountByEmail(
  db: Db,
  email: string
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  return users.findOne({ email });
}

export async function findAccountByIdentifier(
  db: Db,
  identifier: string
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  const normalized = identifier.trim();
  const normalizedLower = normalized.toLowerCase();
  return users.findOne({
    $or: [{ identifier: normalized }, { identifier: normalizedLower }],
  });
}

export async function insertAccount(
  db: Db,
  doc: Omit<UserDoc, "_id">
): Promise<WithId<UserDoc>> {
  const { users } = getTenantCollections(db);
  const result = await users.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateAccountById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<UserDoc, "name" | "status" | "role" | "email" | "passwordHash" | "mustSetPassword">>,
  unsetEmail?: boolean
): Promise<WithId<UserDoc> | null> {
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

  return users.findOneAndUpdate({ _id: id }, update, {
    returnDocument: "after",
    projection: { passwordHash: 0, securityPinHash: 0 },
  });
}

export async function syncStudentStatusByUserId(
  db: Db,
  userId: ObjectId,
  status: UserStatus
): Promise<void> {
  const { students } = getTenantCollections(db);
  await students.updateOne(
    { userId },
    { $set: { status, updatedAt: new Date() } }
  );
}

export async function bulkUpdateStatus(
  db: Db,
  ids: ObjectId[],
  status: UserStatus
): Promise<number> {
  const { users, students } = getTenantCollections(db);
  const now = new Date();
  const [userResult] = await Promise.all([
    users.updateMany({ _id: { $in: ids } }, { $set: { status, updatedAt: now } }),
    students.updateMany({ userId: { $in: ids } }, { $set: { status, updatedAt: now } }),
  ]);
  return userResult.modifiedCount;
}

export async function revokeTokensForUsers(db: Db, userIds: ObjectId[]): Promise<number> {
  if (userIds.length === 0) return 0;
  const { authTokens } = getTenantCollections(db);
  const result = await authTokens.deleteMany({ userId: { $in: userIds } });
  return result.deletedCount;
}

export async function findDefaultDobPasswordByUserId(
  db: Db,
  userId: ObjectId,
  role: UserRole
): Promise<string | null> {
  const { teachers, students } = getTenantCollections(db);
  if (role === "teacher") {
    const teacher = await teachers.findOne({ userId }, { projection: { tanggal_lahir: 1 } });
    return teacher?.tanggal_lahir ?? null;
  }
  if (role === "student") {
    const student = await students.findOne({ userId }, { projection: { tanggal_lahir: 1 } });
    return student?.tanggal_lahir ?? null;
  }
  return null;
}

export async function deleteAccountById(db: Db, id: ObjectId): Promise<boolean> {
  const { users, authTokens } = getTenantCollections(db);
  await authTokens.deleteMany({ userId: id });
  const result = await users.deleteOne({ _id: id });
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
