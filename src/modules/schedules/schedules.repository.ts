import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  ClassDoc,
  DayOfWeek,
  EnrollmentDoc,
  ScheduleDoc,
  Semester,
  StudentDoc,
  SubjectDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface ScheduleListFilter {
  academicYearId?: ObjectId;
  semester?: Semester;
  classId?: ObjectId;
  classIds?: ObjectId[];
  subjectId?: ObjectId;
  teacherId?: ObjectId;
  roomId?: ObjectId;
  room?: string;
  day?: DayOfWeek;
  search?: string;
}

export async function listSchedules(
  db: Db,
  filterParams: ScheduleListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<ScheduleDoc>[]; total: number }> {
  const { schedules } = getTenantCollections(db);
  const filter: Filter<ScheduleDoc> = {};

  if (filterParams.academicYearId) {
    filter.academicYearId = filterParams.academicYearId;
  }
  if (filterParams.semester) {
    filter.semester = filterParams.semester;
  }
  if (filterParams.classIds) {
    filter.classId = { $in: filterParams.classIds };
  } else if (filterParams.classId) {
    filter.classId = filterParams.classId;
  }
  if (filterParams.subjectId) {
    filter.subjectId = filterParams.subjectId;
  }
  if (filterParams.teacherId) {
    filter.teacherId = filterParams.teacherId;
  }
  if (filterParams.roomId) {
    filter.roomId = filterParams.roomId;
  }
  if (filterParams.room) {
    filter.room = { $regex: `^${escapeRegex(filterParams.room)}$`, $options: "i" };
  }
  if (filterParams.day) {
    filter.day = filterParams.day;
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const { classes, subjects, teachers } = getTenantCollections(db);
    const [matchedClasses, matchedSubjects, matchedTeachers] = await Promise.all([
      classes.find({ $or: [{ name: regex }, { grade: regex }, { major: regex }] }, { projection: { _id: 1 } }).toArray(),
      subjects.find({ $or: [{ name: regex }, { code: regex }] }, { projection: { _id: 1 } }).toArray(),
      teachers.find({ $or: [{ name: regex }, { nip: regex }] }, { projection: { _id: 1 } }).toArray(),
    ]);

    const searchOr: Filter<ScheduleDoc>[] = [];
    if (matchedClasses.length > 0) {
      searchOr.push({ classId: { $in: matchedClasses.map((c) => c._id) } });
    }
    if (matchedSubjects.length > 0) {
      searchOr.push({ subjectId: { $in: matchedSubjects.map((s) => s._id) } });
    }
    if (matchedTeachers.length > 0) {
      searchOr.push({ teacherId: { $in: matchedTeachers.map((t) => t._id) } });
    }

    if (searchOr.length === 0) {
      return { items: [], total: 0 };
    }
    filter.$or = searchOr;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    schedules
      .find(filter)
      .sort({ day: 1, startTime: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    schedules.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findScheduleById(
  db: Db,
  id: ObjectId
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);
  return schedules.findOne({ _id: id });
}

export async function findOverlappingSchedule(
  db: Db,
  params: {
    academicYearId: ObjectId;
    semester: Semester;
    day: DayOfWeek;
    classId: ObjectId;
    teacherId: ObjectId;
    roomId?: ObjectId | null;
    room?: string | null;
    startTime: string;
    endTime: string;
    excludeId?: ObjectId;
  }
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);

  const conflictOr: Filter<ScheduleDoc>[] = [
    { classId: params.classId },
    { teacherId: params.teacherId },
  ];
  if (params.roomId) {
    conflictOr.push({ roomId: params.roomId });
  } else if (params.room) {
    conflictOr.push({
      room: { $regex: `^${escapeRegex(params.room)}$`, $options: "i" },
    });
  }

  const filter: Filter<ScheduleDoc> = {
    academicYearId: params.academicYearId,
    semester: params.semester,
    day: params.day,
    $or: conflictOr,
    startTime: { $lt: params.endTime },
    endTime: { $gt: params.startTime },
  };

  if (params.excludeId) {
    filter._id = { $ne: params.excludeId };
  }

  return schedules.findOne(filter);
}

export async function createSchedule(
  db: Db,
  doc: Omit<ScheduleDoc, "_id">
): Promise<WithId<ScheduleDoc>> {
  const { schedules } = getTenantCollections(db);
  const result = await schedules.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateScheduleById(
  db: Db,
  id: ObjectId,
  setFields: Partial<
    Pick<
      ScheduleDoc,
      | "academicYearId"
      | "semester"
      | "classId"
      | "subjectId"
      | "teacherId"
      | "roomId"
      | "room"
      | "day"
      | "startTime"
      | "endTime"
    >
  >
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);
  return schedules.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteScheduleById(db: Db, id: ObjectId): Promise<boolean> {
  const { schedules } = getTenantCollections(db);
  const result = await schedules.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findSubjectById(
  db: Db,
  id: ObjectId
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOne({ _id: id });
}

export async function findTeacherById(
  db: Db,
  id: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ _id: id });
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

export async function findEnrollmentsByStudentId(
  db: Db,
  studentId: ObjectId,
  academicYearId?: ObjectId
): Promise<WithId<EnrollmentDoc>[]> {
  const { enrollments } = getTenantCollections(db);
  const filter: Filter<EnrollmentDoc> = { studentId };
  if (academicYearId) {
    filter.academicYearId = academicYearId;
  }
  return enrollments.find(filter).toArray();
}

export async function findScheduleRelationsByIds(
  db: Db,
  ids: {
    academicYearIds: ObjectId[];
    classIds: ObjectId[];
    subjectIds: ObjectId[];
    teacherIds: ObjectId[];
  }
) {
  const { academicYears, classes, subjects, teachers } = getTenantCollections(db);
  const [academicYearDocs, classDocs, subjectDocs, teacherDocs] = await Promise.all([
    ids.academicYearIds.length > 0
      ? academicYears.find({ _id: { $in: ids.academicYearIds } }).toArray()
      : Promise.resolve([]),
    ids.classIds.length > 0
      ? classes.find({ _id: { $in: ids.classIds } }).toArray()
      : Promise.resolve([]),
    ids.subjectIds.length > 0
      ? subjects.find({ _id: { $in: ids.subjectIds } }).toArray()
      : Promise.resolve([]),
    ids.teacherIds.length > 0
      ? teachers.find({ _id: { $in: ids.teacherIds } }).toArray()
      : Promise.resolve([]),
  ]);

  return { academicYearDocs, classDocs, subjectDocs, teacherDocs };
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
