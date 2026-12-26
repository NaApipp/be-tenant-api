import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  EnrollmentDoc,
  GradeDoc,
  GradeType,
  ScheduleDoc,
  Semester,
  StudentDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";

export interface GradeListFilter {
  studentId?: ObjectId;
  subjectId?: ObjectId;
  academicYearId?: ObjectId;
  semester?: Semester;
  type?: GradeType;
  allowedScopes?: Array<{
    studentId: ObjectId;
    subjectId: ObjectId;
    academicYearId: ObjectId;
    semester: Semester;
  }>;
}

export async function listGrades(
  db: Db,
  filterParams: GradeListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<GradeDoc>[]; total: number }> {
  const { grades } = getTenantCollections(db);
  const filter: Filter<GradeDoc> = {};

  if (filterParams.studentId) filter.studentId = filterParams.studentId;
  if (filterParams.subjectId) filter.subjectId = filterParams.subjectId;
  if (filterParams.academicYearId) filter.academicYearId = filterParams.academicYearId;
  if (filterParams.semester) filter.semester = filterParams.semester;
  if (filterParams.type) filter.type = filterParams.type;

  if (filterParams.allowedScopes) {
    if (filterParams.allowedScopes.length === 0) {
      return { items: [], total: 0 };
    }
    filter.$or = filterParams.allowedScopes.map((s) => ({
      studentId: s.studentId,
      subjectId: s.subjectId,
      academicYearId: s.academicYearId,
      semester: s.semester,
    }));
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    grades
      .find(filter)
      .sort({ academicYearId: -1, semester: 1, subjectId: 1, studentId: 1, type: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    grades.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findGradeById(
  db: Db,
  id: ObjectId
): Promise<WithId<GradeDoc> | null> {
  const { grades } = getTenantCollections(db);
  return grades.findOne({ _id: id });
}

export async function createGrade(
  db: Db,
  doc: Omit<GradeDoc, "_id">
): Promise<WithId<GradeDoc>> {
  const { grades } = getTenantCollections(db);
  const result = await grades.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateGradeById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<GradeDoc, "type" | "score">>
): Promise<WithId<GradeDoc> | null> {
  const { grades } = getTenantCollections(db);
  return grades.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteGradeById(db: Db, id: ObjectId): Promise<boolean> {
  const { grades } = getTenantCollections(db);
  const result = await grades.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findStudentByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ userId });
}

export async function findEnrollmentByStudentAndYear(
  db: Db,
  studentId: ObjectId,
  academicYearId: ObjectId
): Promise<WithId<EnrollmentDoc> | null> {
  const { enrollments } = getTenantCollections(db);
  return enrollments.findOne({ studentId, academicYearId });
}

export async function findTeachingSchedule(
  db: Db,
  params: {
    teacherId: ObjectId;
    classId: ObjectId;
    subjectId: ObjectId;
    academicYearId: ObjectId;
    semester: Semester;
  }
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);
  return schedules.findOne({
    teacherId: params.teacherId,
    classId: params.classId,
    subjectId: params.subjectId,
    academicYearId: params.academicYearId,
    semester: params.semester,
  });
}

export async function findSchedulesByTeacher(
  db: Db,
  teacherId: ObjectId,
  filter?: { subjectId?: ObjectId; academicYearId?: ObjectId; semester?: Semester }
): Promise<WithId<ScheduleDoc>[]> {
  const { schedules } = getTenantCollections(db);
  const query: Filter<ScheduleDoc> = { teacherId };
  if (filter?.subjectId) query.subjectId = filter.subjectId;
  if (filter?.academicYearId) query.academicYearId = filter.academicYearId;
  if (filter?.semester) query.semester = filter.semester;
  return schedules.find(query).toArray();
}

export async function findEnrollmentsByClassesAndYears(
  db: Db,
  pairs: Array<{ classId: ObjectId; academicYearId: ObjectId }>
): Promise<WithId<EnrollmentDoc>[]> {
  if (pairs.length === 0) return [];
  const { enrollments } = getTenantCollections(db);
  return enrollments
    .find({
      $or: pairs.map((p) => ({ classId: p.classId, academicYearId: p.academicYearId })),
    })
    .toArray();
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
