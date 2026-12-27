import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  ClassDoc,
  EnrollmentDoc,
  StudentDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function listClasses(
  db: Db,
  params: {
    page: number;
    limit: number;
    search?: string;
    academicYearId?: ObjectId;
    teacherScope?: { teacherId: ObjectId; taughtClassIds: ObjectId[] };
  }
): Promise<{ items: WithId<ClassDoc>[]; total: number }> {
  const { classes } = getTenantCollections(db);
  const filter: Filter<ClassDoc> = {};
  const andConditions: Filter<ClassDoc>[] = [];

  if (params.academicYearId) {
    filter.academicYearId = params.academicYearId;
  }

  if (params.search) {
    const safe = escapeRegex(params.search);
    andConditions.push({
      $or: [
        { name: { $regex: safe, $options: "i" } },
        { grade: { $regex: safe, $options: "i" } },
        { major: { $regex: safe, $options: "i" } },
      ],
    });
  }

  if (params.teacherScope) {
    const scopeConditions: Filter<ClassDoc>[] = [
      { homeroomTeacherId: params.teacherScope.teacherId },
    ];
    if (params.teacherScope.taughtClassIds.length > 0) {
      scopeConditions.push({ _id: { $in: params.teacherScope.taughtClassIds } });
    }
    andConditions.push({ $or: scopeConditions });
  }

  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    classes.find(filter).sort({ grade: 1, name: 1 }).skip(skip).limit(params.limit).toArray(),
    classes.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findTaughtClassIds(
  db: Db,
  teacherId: ObjectId,
  academicYearId: ObjectId
): Promise<ObjectId[]> {
  const { schedules } = getTenantCollections(db);
  return schedules.distinct("classId", { teacherId, academicYearId });
}

export async function hasTeachingScheduleInClass(
  db: Db,
  teacherId: ObjectId,
  classId: ObjectId,
  academicYearId: ObjectId
): Promise<boolean> {
  const { schedules } = getTenantCollections(db);
  const ref = await schedules.findOne(
    { teacherId, classId, academicYearId },
    { projection: { _id: 1 } }
  );
  return Boolean(ref);
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findHomeroomClassConflict(
  db: Db,
  homeroomTeacherId: ObjectId,
  academicYearId: ObjectId,
  excludeClassId?: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  const filter: Filter<ClassDoc> = { homeroomTeacherId, academicYearId };
  if (excludeClassId) {
    filter._id = { $ne: excludeClassId };
  }
  return classes.findOne(filter);
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findTeacherById(
  db: Db,
  id: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ _id: id });
}

export async function createClass(
  db: Db,
  doc: Omit<ClassDoc, "_id">
): Promise<WithId<ClassDoc>> {
  const { classes } = getTenantCollections(db);
  const result = await classes.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateClassById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<ClassDoc, "name" | "grade" | "major" | "academicYearId" | "homeroomTeacherId">>,
  unsetMajor?: boolean
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  const update: {
    $set: Partial<ClassDoc>;
    $unset?: { major: "" };
  } = {
    $set: { ...setFields, updatedAt: new Date() },
  };
  if (unsetMajor) {
    update.$unset = { major: "" };
  }
  return classes.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
}

export async function hasEnrollmentsInClass(db: Db, classId: ObjectId): Promise<boolean> {
  const { enrollments } = getTenantCollections(db);
  const ref = await enrollments.findOne({ classId }, { projection: { _id: 1 } });
  return Boolean(ref);
}

export async function deleteClassById(db: Db, id: ObjectId): Promise<boolean> {
  const { classes } = getTenantCollections(db);
  const result = await classes.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function listClassStudents(
  db: Db,
  classId: ObjectId,
  params: { page: number; limit: number; search?: string }
): Promise<{ items: WithId<StudentDoc>[]; total: number }> {
  const { enrollments, students } = getTenantCollections(db);
  const classEnrollments = await enrollments.find({ classId }).toArray();
  const studentIds = classEnrollments.map((e) => e.studentId);

  if (studentIds.length === 0) {
    return { items: [], total: 0 };
  }

  const filter: Filter<StudentDoc> = {
    _id: { $in: studentIds },
  };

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

export async function countStudentsByIds(db: Db, studentIds: ObjectId[]): Promise<number> {
  if (studentIds.length === 0) return 0;
  const { students } = getTenantCollections(db);
  return students.countDocuments({ _id: { $in: studentIds } });
}

export async function findExistingEnrollmentsForYear(
  db: Db,
  studentIds: ObjectId[],
  academicYearId: ObjectId
): Promise<WithId<EnrollmentDoc>[]> {
  if (studentIds.length === 0) return [];
  const { enrollments } = getTenantCollections(db);
  return enrollments
    .find({
      studentId: { $in: studentIds },
      academicYearId,
    })
    .toArray();
}

export async function insertEnrollments(
  db: Db,
  docs: Omit<EnrollmentDoc, "_id">[]
): Promise<void> {
  if (docs.length === 0) return;
  const { enrollments } = getTenantCollections(db);
  await enrollments.insertMany(docs);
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
