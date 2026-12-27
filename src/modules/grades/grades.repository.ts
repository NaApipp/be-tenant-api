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
import { escapeRegex } from "../../utils/escapeRegex";

export interface GradeListFilter {
  studentId?: ObjectId;
  subjectId?: ObjectId;
  academicYearId?: ObjectId;
  semester?: Semester;
  type?: GradeType;
  search?: string;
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

  const andConditions: Filter<GradeDoc>[] = [];

  if (filterParams.allowedScopes) {
    if (filterParams.allowedScopes.length === 0) {
      return { items: [], total: 0 };
    }
    andConditions.push({
      $or: filterParams.allowedScopes.map((s) => ({
        studentId: s.studentId,
        subjectId: s.subjectId,
        academicYearId: s.academicYearId,
        semester: s.semester,
      })),
    });
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const { students, subjects, classes, enrollments } = getTenantCollections(db);
    const [matchedStudents, matchedSubjects, matchedClasses] = await Promise.all([
      students.find({ $or: [{ name: regex }, { nisn: regex }] }, { projection: { _id: 1 } }).toArray(),
      subjects.find({ $or: [{ name: regex }, { code: regex }] }, { projection: { _id: 1 } }).toArray(),
      classes.find({ $or: [{ name: regex }, { grade: regex }, { major: regex }] }, { projection: { _id: 1 } }).toArray(),
    ]);

    const searchOr: Filter<GradeDoc>[] = [];
    if (matchedStudents.length > 0) {
      searchOr.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
    }
    if (matchedSubjects.length > 0) {
      searchOr.push({ subjectId: { $in: matchedSubjects.map((s) => s._id) } });
    }
    if (matchedClasses.length > 0) {
      const matchedEnrollments = await enrollments
        .find(
          { classId: { $in: matchedClasses.map((c) => c._id) } },
          { projection: { studentId: 1, academicYearId: 1 } }
        )
        .toArray();
      for (const e of matchedEnrollments) {
        searchOr.push({ studentId: e.studentId, academicYearId: e.academicYearId });
      }
    }

    if (searchOr.length === 0) {
      return { items: [], total: 0 };
    }
    andConditions.push({ $or: searchOr });
  }

  if (andConditions.length === 1) {
    filter.$or = andConditions[0].$or;
  } else if (andConditions.length > 1) {
    filter.$and = andConditions;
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

export async function findGradeRelations(
  db: Db,
  docs: WithId<GradeDoc>[]
) {
  const { students, subjects, academicYears, enrollments, classes, schedules, teachers } =
    getTenantCollections(db);

  const studentIdMap = new Map<string, ObjectId>();
  const subjectIdMap = new Map<string, ObjectId>();
  const academicYearIdMap = new Map<string, ObjectId>();
  const enrollmentPairMap = new Map<string, { studentId: ObjectId; academicYearId: ObjectId }>();

  for (const doc of docs) {
    studentIdMap.set(doc.studentId.toHexString(), doc.studentId);
    subjectIdMap.set(doc.subjectId.toHexString(), doc.subjectId);
    academicYearIdMap.set(doc.academicYearId.toHexString(), doc.academicYearId);
    const pairKey = `${doc.studentId.toHexString()}:${doc.academicYearId.toHexString()}`;
    if (!enrollmentPairMap.has(pairKey)) {
      enrollmentPairMap.set(pairKey, {
        studentId: doc.studentId,
        academicYearId: doc.academicYearId,
      });
    }
  }

  const enrollmentPairs = Array.from(enrollmentPairMap.values());
  const [studentDocs, subjectDocs, academicYearDocs, enrollmentDocs] = await Promise.all([
    studentIdMap.size > 0
      ? students.find({ _id: { $in: Array.from(studentIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    subjectIdMap.size > 0
      ? subjects.find({ _id: { $in: Array.from(subjectIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    academicYearIdMap.size > 0
      ? academicYears.find({ _id: { $in: Array.from(academicYearIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    enrollmentPairs.length > 0
      ? enrollments.find({ $or: enrollmentPairs }).toArray()
      : Promise.resolve([]),
  ]);

  const classIdMap = new Map<string, ObjectId>();
  const enrollmentClassByStudentYear = new Map<string, ObjectId>();
  for (const e of enrollmentDocs) {
    classIdMap.set(e.classId.toHexString(), e.classId);
    enrollmentClassByStudentYear.set(
      `${e.studentId.toHexString()}:${e.academicYearId.toHexString()}`,
      e.classId
    );
  }

  const scheduleTupleMap = new Map<
    string,
    { classId: ObjectId; subjectId: ObjectId; academicYearId: ObjectId; semester: Semester }
  >();
  for (const doc of docs) {
    const classId = enrollmentClassByStudentYear.get(
      `${doc.studentId.toHexString()}:${doc.academicYearId.toHexString()}`
    );
    if (!classId) continue;
    const tupleKey = `${classId.toHexString()}:${doc.subjectId.toHexString()}:${doc.academicYearId.toHexString()}:${doc.semester}`;
    if (!scheduleTupleMap.has(tupleKey)) {
      scheduleTupleMap.set(tupleKey, {
        classId,
        subjectId: doc.subjectId,
        academicYearId: doc.academicYearId,
        semester: doc.semester,
      });
    }
  }

  const scheduleTuples = Array.from(scheduleTupleMap.values());
  const [classDocs, scheduleDocs] = await Promise.all([
    classIdMap.size > 0
      ? classes.find({ _id: { $in: Array.from(classIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    scheduleTuples.length > 0
      ? schedules.find({ $or: scheduleTuples }).toArray()
      : Promise.resolve([]),
  ]);

  const teacherIdMap = new Map<string, ObjectId>();
  for (const s of scheduleDocs) {
    teacherIdMap.set(s.teacherId.toHexString(), s.teacherId);
  }

  const teacherDocs =
    teacherIdMap.size > 0
      ? await teachers.find({ _id: { $in: Array.from(teacherIdMap.values()) } }).toArray()
      : [];

  return {
    studentDocs,
    subjectDocs,
    academicYearDocs,
    enrollmentClassByStudentYear,
    classDocs,
    scheduleDocs,
    teacherDocs,
  };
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
