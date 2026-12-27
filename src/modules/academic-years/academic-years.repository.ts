import { Db, Filter, ObjectId, WithId } from "mongodb";
import { AcademicYearDoc, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listAcademicYears(
  db: Db,
  params: { page: number; limit: number; search?: string; isActive?: boolean }
): Promise<{ items: WithId<AcademicYearDoc>[]; total: number }> {
  const { academicYears } = getTenantCollections(db);
  const filter: Filter<AcademicYearDoc> = {};

  if (params.search) {
    filter.year = { $regex: escapeRegex(params.search), $options: "i" };
  }
  if (typeof params.isActive === "boolean") {
    filter.isActive = params.isActive;
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    academicYears
      .find(filter)
      .sort({ isActive: -1, year: -1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    academicYears.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findAcademicYearByYear(
  db: Db,
  year: string
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ year });
}

export async function deactivateOtherAcademicYears(
  db: Db,
  excludeId?: ObjectId
): Promise<void> {
  const { academicYears } = getTenantCollections(db);
  const filter: Filter<AcademicYearDoc> = { isActive: true };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }
  await academicYears.updateMany(filter, {
    $set: { isActive: false, updatedAt: new Date() },
  });
}

export async function createAcademicYear(
  db: Db,
  doc: Omit<AcademicYearDoc, "_id">
): Promise<WithId<AcademicYearDoc>> {
  const { academicYears } = getTenantCollections(db);
  const result = await academicYears.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateAcademicYearById(
  db: Db,
  id: ObjectId,
  updates: Partial<Pick<AcademicYearDoc, "year" | "activeSemester" | "isActive">>
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOneAndUpdate(
    { _id: id },
    { $set: { ...updates, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function isAcademicYearUsed(db: Db, id: ObjectId): Promise<boolean> {
  const { classes, enrollments } = getTenantCollections(db);
  const [classRef, enrollmentRef] = await Promise.all([
    classes.findOne({ academicYearId: id }, { projection: { _id: 1 } }),
    enrollments.findOne({ academicYearId: id }, { projection: { _id: 1 } }),
  ]);
  return Boolean(classRef || enrollmentRef);
}

export async function deleteAcademicYearById(db: Db, id: ObjectId): Promise<boolean> {
  const { academicYears } = getTenantCollections(db);
  const result = await academicYears.deleteOne({ _id: id });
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
