import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AttendanceDoc,
  AttendanceStatus,
  ClassDoc,
  StudentDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface AttendanceListFilter {
  classId?: ObjectId;
  classIds?: ObjectId[];
  studentId?: ObjectId;
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: AttendanceStatus;
  search?: string;
}

export async function listAttendances(
  db: Db,
  filterParams: AttendanceListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<AttendanceDoc>[]; total: number }> {
  const { attendances } = getTenantCollections(db);
  const filter: Filter<AttendanceDoc> = {};

  if (filterParams.classIds) {
    filter.classId = { $in: filterParams.classIds };
  } else if (filterParams.classId) {
    filter.classId = filterParams.classId;
  }
  if (filterParams.studentId) {
    filter.studentId = filterParams.studentId;
  }
  if (filterParams.status) {
    filter.status = filterParams.status;
  }
  if (filterParams.date) {
    filter.date = filterParams.date;
  } else if (filterParams.startDate || filterParams.endDate) {
    const range: { $gte?: string; $lte?: string } = {};
    if (filterParams.startDate) range.$gte = filterParams.startDate;
    if (filterParams.endDate) range.$lte = filterParams.endDate;
    filter.date = range;
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const { students, classes } = getTenantCollections(db);
    const [matchedStudents, matchedClasses] = await Promise.all([
      students.find({ $or: [{ name: regex }, { nisn: regex }] }, { projection: { _id: 1 } }).toArray(),
      classes.find({ $or: [{ name: regex }, { grade: regex }, { major: regex }] }, { projection: { _id: 1 } }).toArray(),
    ]);

    const searchOr: Filter<AttendanceDoc>[] = [];
    if (matchedStudents.length > 0) {
      searchOr.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
    }
    if (matchedClasses.length > 0) {
      searchOr.push({ classId: { $in: matchedClasses.map((c) => c._id) } });
    }

    if (searchOr.length === 0) {
      return { items: [], total: 0 };
    }
    filter.$or = searchOr;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    attendances
      .find(filter)
      .sort({ date: -1, classId: 1, studentId: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    attendances.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findAttendanceById(
  db: Db,
  id: ObjectId
): Promise<WithId<AttendanceDoc> | null> {
  const { attendances } = getTenantCollections(db);
  return attendances.findOne({ _id: id });
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findHomeroomClassesByTeacherId(
  db: Db,
  teacherId: ObjectId
): Promise<WithId<ClassDoc>[]> {
  const { classes } = getTenantCollections(db);
  return classes.find({ homeroomTeacherId: teacherId }).toArray();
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

export async function countEnrolledStudentsInClass(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId,
  studentIds: ObjectId[]
): Promise<number> {
  if (studentIds.length === 0) return 0;
  const { enrollments } = getTenantCollections(db);
  return enrollments.countDocuments({
    classId,
    academicYearId,
    studentId: { $in: studentIds },
  });
}

export async function bulkUpsertAttendances(
  db: Db,
  params: {
    classId: ObjectId;
    date: string;
    recordedBy: ObjectId;
    records: Array<{ studentId: ObjectId; status: AttendanceStatus }>;
  }
): Promise<{ matchedCount: number; modifiedCount: number; upsertedCount: number }> {
  const { attendances } = getTenantCollections(db);
  const now = new Date();

  const ops = params.records.map((rec) => ({
    updateOne: {
      filter: { studentId: rec.studentId, date: params.date },
      update: {
        $set: {
          classId: params.classId,
          status: rec.status,
          recordedBy: params.recordedBy,
          updatedAt: now,
        },
        $setOnInsert: {
          studentId: rec.studentId,
          date: params.date,
          createdAt: now,
        },
      },
      upsert: true,
    },
  }));

  const result = await attendances.bulkWrite(ops, { ordered: false });
  return {
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
    upsertedCount: result.upsertedCount,
  };
}

export async function updateAttendanceStatusById(
  db: Db,
  id: ObjectId,
  status: AttendanceStatus,
  recordedBy: ObjectId
): Promise<WithId<AttendanceDoc> | null> {
  const { attendances } = getTenantCollections(db);
  return attendances.findOneAndUpdate(
    { _id: id },
    {
      $set: {
        status,
        recordedBy,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
}

export async function findAttendanceRelationsByIds(
  db: Db,
  ids: {
    studentIds: ObjectId[];
    classIds: ObjectId[];
    recordedByUserIds: ObjectId[];
  }
) {
  const { students, classes, users } = getTenantCollections(db);
  const [studentDocs, classDocs, userDocs] = await Promise.all([
    ids.studentIds.length > 0
      ? students.find({ _id: { $in: ids.studentIds } }).toArray()
      : Promise.resolve([]),
    ids.classIds.length > 0
      ? classes.find({ _id: { $in: ids.classIds } }).toArray()
      : Promise.resolve([]),
    ids.recordedByUserIds.length > 0
      ? users.find({ _id: { $in: ids.recordedByUserIds } }, { projection: { passwordHash: 0 } }).toArray()
      : Promise.resolve([]),
  ]);

  return { studentDocs, classDocs, userDocs };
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
