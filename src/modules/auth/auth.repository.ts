import { Db, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  AuthTokenDoc,
  ClassDoc,
  StudentDoc,
  TeacherDoc,
  UserDoc,
  getTenantCollections,
} from "../../database/collections";

export async function findUserByIdentifierOrEmail(
  db: Db,
  identifier: string
): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  const normalized = identifier.trim();
  const normalizedLower = normalized.toLowerCase();

  return users.findOne({
    $or: [{ identifier: normalized }, { identifier: normalizedLower }, { email: normalizedLower }],
  });
}

export async function findUserById(db: Db, userId: ObjectId): Promise<WithId<UserDoc> | null> {
  const { users } = getTenantCollections(db);
  return users.findOne({ _id: userId });
}

export async function updateUserPassword(
  db: Db,
  userId: ObjectId,
  passwordHash: string
): Promise<void> {
  const { users } = getTenantCollections(db);
  await users.updateOne(
    { _id: userId },
    {
      $set: {
        passwordHash,
        mustSetPassword: false,
        updatedAt: new Date(),
      },
    }
  );
}

export async function updateUserSecurityPin(
  db: Db,
  userId: ObjectId,
  securityPinHash: string
): Promise<void> {
  const { users } = getTenantCollections(db);
  await users.updateOne(
    { _id: userId },
    {
      $set: {
        securityPinHash,
        updatedAt: new Date(),
      },
    }
  );
}

export async function createRefreshToken(
  db: Db,
  userId: ObjectId,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  const { authTokens } = getTenantCollections(db);
  await authTokens.insertOne({
    userId,
    type: "refresh",
    tokenHash,
    expiresAt,
    createdAt: new Date(),
  });
}

export async function findValidRefreshToken(
  db: Db,
  tokenHash: string
): Promise<WithId<AuthTokenDoc> | null> {
  const { authTokens } = getTenantCollections(db);
  return authTokens.findOne({
    tokenHash,
    type: "refresh",
    expiresAt: { $gt: new Date() },
  });
}

export async function deleteRefreshTokenByHash(db: Db, tokenHash: string): Promise<boolean> {
  const { authTokens } = getTenantCollections(db);
  const result = await authTokens.deleteOne({ tokenHash, type: "refresh" });
  return result.deletedCount > 0;
}

export async function deleteAllRefreshTokensByUser(db: Db, userId: ObjectId): Promise<void> {
  const { authTokens } = getTenantCollections(db);
  await authTokens.deleteMany({ userId, type: "refresh" });
}

export async function findStudentByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ userId });
}

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findHomeroomClassByTeacherAndYear(
  db: Db,
  teacherId: ObjectId,
  academicYearId: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ homeroomTeacherId: teacherId, academicYearId });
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
