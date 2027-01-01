import { Db, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  ClassDoc,
  EnrollmentDoc,
  GradeDoc,
  NotificationDoc,
  ReportCardSettingsDoc,
  ReportCardSubmissionDoc,
  ScheduleDoc,
  Semester,
  StudentDoc,
  SubjectDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findReportCardSettings(
  db: Db
): Promise<WithId<ReportCardSettingsDoc> | null> {
  const { reportCardSettings } = getTenantCollections(db);
  return reportCardSettings.findOne({});
}

export async function findAllClasses(db: Db): Promise<WithId<ClassDoc>[]> {
  const { classes } = getTenantCollections(db);
  return classes.find({}).sort({ grade: 1, name: 1 }).toArray();
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findClassesByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<ClassDoc>[]> {
  if (ids.length === 0) return [];
  const { classes } = getTenantCollections(db);
  return classes.find({ _id: { $in: ids } }).toArray();
}

export async function findSubjectById(
  db: Db,
  id: ObjectId
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOne({ _id: id });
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
  return teachers.find({ _id: { $in: ids } }).toArray();
}

export async function findSchedulesByTerm(
  db: Db,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ScheduleDoc>[]> {
  const { schedules } = getTenantCollections(db);
  return schedules.find({ academicYearId, semester }).toArray();
}

export async function findEnrollmentsByClassesAndYear(
  db: Db,
  classIds: ObjectId[],
  academicYearId: ObjectId
): Promise<WithId<EnrollmentDoc>[]> {
  if (classIds.length === 0) return [];
  const { enrollments } = getTenantCollections(db);
  return enrollments
    .find({ classId: { $in: classIds }, academicYearId })
    .toArray();
}

export async function findStudentsByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<StudentDoc>[]> {
  if (ids.length === 0) return [];
  const { students } = getTenantCollections(db);
  return students
    .find({ _id: { $in: ids } })
    .sort({ name: 1 })
    .toArray();
}

export async function findGradesByTerm(
  db: Db,
  academicYearId: ObjectId,
  semester: Semester,
  subjectIds: ObjectId[],
  studentIds: ObjectId[]
): Promise<WithId<GradeDoc>[]> {
  if (subjectIds.length === 0 || studentIds.length === 0) return [];
  const { grades } = getTenantCollections(db);
  return grades
    .find({
      academicYearId,
      semester,
      subjectId: { $in: subjectIds },
      studentId: { $in: studentIds },
    })
    .toArray();
}

export async function findSubmissionsByTerm(
  db: Db,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ReportCardSubmissionDoc>[]> {
  const { reportCardSubmissions } = getTenantCollections(db);
  return reportCardSubmissions.find({ academicYearId, semester }).toArray();
}

export async function findSubmissionForClassSubject(
  db: Db,
  academicYearId: ObjectId,
  semester: Semester,
  classId: ObjectId,
  subjectId: ObjectId
): Promise<WithId<ReportCardSubmissionDoc> | null> {
  const { reportCardSubmissions } = getTenantCollections(db);
  return reportCardSubmissions.findOne({
    academicYearId,
    semester,
    classId,
    subjectId,
  });
}

export async function insertNotifications(
  db: Db,
  docs: Omit<NotificationDoc, "_id">[]
): Promise<number> {
  if (docs.length === 0) return 0;
  const { notifications } = getTenantCollections(db);
  const result = await notifications.insertMany(docs);
  return result.insertedCount;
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
