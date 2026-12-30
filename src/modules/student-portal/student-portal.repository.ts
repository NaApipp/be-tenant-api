import { Db, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  AnnouncementDoc,
  AttendanceDoc,
  AttendanceStatus,
  ClassDoc,
  EnrollmentDoc,
  GradeDoc,
  ScheduleDoc,
  Semester,
  StudentDoc,
  SubjectDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";

export async function findStudentByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ userId });
}

export async function getActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findEnrollmentForStudent(
  db: Db,
  studentId: ObjectId,
  academicYearId?: ObjectId
): Promise<WithId<EnrollmentDoc> | null> {
  const { enrollments } = getTenantCollections(db);
  if (academicYearId) {
    return enrollments.findOne({ studentId, academicYearId });
  }
  return enrollments.findOne({ studentId }, { sort: { createdAt: -1 } });
}

export async function findClassById(
  db: Db,
  classId: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: classId });
}

export async function findSchedulesForClass(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ScheduleDoc>[]> {
  const { schedules } = getTenantCollections(db);
  return schedules
    .find({ classId, academicYearId, semester })
    .sort({ day: 1, startTime: 1 })
    .toArray();
}

export async function findSubjectsByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<SubjectDoc>[]> {
  if (ids.length === 0) return [];
  const { subjects } = getTenantCollections(db);
  return subjects.find({ _id: { $in: ids } }).toArray();
}

export async function findTeachersByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<TeacherDoc>[]> {
  if (ids.length === 0) return [];
  const { teachers } = getTenantCollections(db);
  return teachers
    .find({ _id: { $in: ids } }, { projection: { _id: 1, name: 1 } })
    .toArray();
}

export async function getStudentAttendanceSummary(
  db: Db,
  studentId: ObjectId
): Promise<Record<AttendanceStatus, number>> {
  const { attendances } = getTenantCollections(db);
  const rows = await attendances
    .aggregate<{ _id: AttendanceStatus; count: number }>([
      { $match: { studentId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
    .toArray();

  const summary: Record<AttendanceStatus, number> = {
    hadir: 0,
    izin: 0,
    sakit: 0,
    alpa: 0,
  };

  for (const row of rows) {
    if (row._id in summary) {
      summary[row._id] = row.count;
    }
  }

  return summary;
}

export async function getRecentStudentAttendances(
  db: Db,
  studentId: ObjectId,
  limit = 10
): Promise<WithId<AttendanceDoc>[]> {
  const { attendances } = getTenantCollections(db);
  return attendances
    .find({ studentId })
    .sort({ date: -1 })
    .limit(limit)
    .toArray();
}

export async function getStudentGrades(
  db: Db,
  studentId: ObjectId,
  term?: { academicYearId: ObjectId; semester: Semester }
): Promise<WithId<GradeDoc>[]> {
  const { grades } = getTenantCollections(db);
  const filter = term
    ? { studentId, academicYearId: term.academicYearId, semester: term.semester }
    : { studentId };

  return grades.find(filter).sort({ subjectId: 1, type: 1 }).toArray();
}

export async function getStudentAnnouncements(
  db: Db,
  limit = 10,
  classId?: ObjectId
): Promise<WithId<AnnouncementDoc>[]> {
  const { announcements } = getTenantCollections(db);
  const classVisibility = classId
    ? [
        { targetClassIds: { $exists: false } },
        { targetClassIds: { $size: 0 } },
        { targetClassIds: classId },
      ]
    : [{ targetClassIds: { $exists: false } }, { targetClassIds: { $size: 0 } }];

  return announcements
    .find({
      targetRoles: "student",
      $or: classVisibility,
    })
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(limit)
    .toArray();
}
