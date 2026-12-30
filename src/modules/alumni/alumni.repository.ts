import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  ClassDoc,
  ReportCardDoc,
  ReportCardSettingsDoc,
  StudentDoc,
  StudentGraduationInfo,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface AlumniListFilter {
  academicYearId?: ObjectId;
  graduationYear?: string;
  classId?: ObjectId;
  search?: string;
}

export async function listAlumni(
  db: Db,
  filterParams: AlumniListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<StudentDoc>[]; total: number }> {
  const { students } = getTenantCollections(db);
  const filter: Filter<StudentDoc> = {
    "graduation.status": "graduated",
  };

  if (filterParams.academicYearId) {
    filter["graduation.academicYearId"] = filterParams.academicYearId;
  }
  if (filterParams.graduationYear) {
    filter["graduation.graduationYear"] = filterParams.graduationYear;
  }
  if (filterParams.classId) {
    filter["graduation.classId"] = filterParams.classId;
  }
  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    filter.$or = [
      { name: { $regex: safe, $options: "i" } },
      { nisn: { $regex: safe, $options: "i" } },
      { "graduation.certificateNumber": { $regex: safe, $options: "i" } },
      { "graduation.sklNumber": { $regex: safe, $options: "i" } },
    ];
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    students
      .find(filter)
      .sort({ "graduation.graduatedAt": -1, name: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    students.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findStudentById(
  db: Db,
  studentId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ _id: studentId });
}

export async function findAlumniByStudentId(
  db: Db,
  studentId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({
    _id: studentId,
    "graduation.status": "graduated",
  });
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findStudentEnrollmentClassId(
  db: Db,
  studentId: ObjectId,
  academicYearId: ObjectId
): Promise<ObjectId | null> {
  const { enrollments } = getTenantCollections(db);
  const enrollment = await enrollments.findOne(
    { studentId, academicYearId },
    { projection: { classId: 1 } }
  );
  return enrollment?.classId ?? null;
}

export async function findDuplicateCertificateOrSkl(
  db: Db,
  params: {
    certificateNumber?: string | null;
    sklNumber?: string | null;
    excludeStudentId?: ObjectId;
  }
): Promise<WithId<StudentDoc> | null> {
  const orConditions: Filter<StudentDoc>[] = [];
  if (params.certificateNumber) {
    orConditions.push({ "graduation.certificateNumber": params.certificateNumber });
  }
  if (params.sklNumber) {
    orConditions.push({ "graduation.sklNumber": params.sklNumber });
  }
  if (orConditions.length === 0) return null;

  const { students } = getTenantCollections(db);
  const filter: Filter<StudentDoc> = { $or: orConditions };
  if (params.excludeStudentId) {
    filter._id = { $ne: params.excludeStudentId };
  }
  return students.findOne(filter, { projection: { _id: 1 } });
}

export async function graduateStudentRecord(
  db: Db,
  studentId: ObjectId,
  userId: ObjectId,
  graduation: StudentGraduationInfo
): Promise<WithId<StudentDoc> | null> {
  const { students, users } = getTenantCollections(db);
  const now = new Date();

  const [updatedStudent] = await Promise.all([
    students.findOneAndUpdate(
      { _id: studentId },
      {
        $set: {
          graduation,
          status: "inactive",
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    ),
    users.updateOne(
      { _id: userId },
      { $set: { status: "inactive", updatedAt: now } }
    ),
  ]);

  return updatedStudent;
}

export async function updateAlumniGraduationFields(
  db: Db,
  studentId: ObjectId,
  setFields: Record<string, unknown>
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOneAndUpdate(
    { _id: studentId, "graduation.status": "graduated" },
    {
      $set: {
        ...setFields,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
}

export async function findLatestReportCardForStudent(
  db: Db,
  studentId: ObjectId
): Promise<WithId<ReportCardDoc> | null> {
  const { reportCards } = getTenantCollections(db);
  return reportCards
    .find({ studentId })
    .sort({ updatedAt: -1, createdAt: -1 })
    .limit(1)
    .next();
}

export async function findReportCardSettings(
  db: Db
): Promise<WithId<ReportCardSettingsDoc> | null> {
  const { reportCardSettings } = getTenantCollections(db);
  return reportCardSettings.findOne({});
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
