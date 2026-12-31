import { Db, ObjectId, WithId } from "mongodb";
import { SchoolDoc, StudentDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import { formatDocumentSchool } from "../school-profile/school-profile.constants";
import { findSchoolProfile } from "../school-profile/school-profile.repository";
import {
  AlumniListFilter,
  createAuditLog,
  findAcademicYearById,
  findActiveAcademicYear,
  findAlumniByStudentId,
  findClassById,
  findDuplicateCertificateOrSkl,
  findLatestReportCardForStudent,
  findReportCardSettings,
  findStudentById,
  findStudentEnrollmentClassId,
  graduateStudentRecord,
  listAlumni,
  updateAlumniGraduationFields,
} from "./alumni.repository";
import {
  GetAlumniCertificateQuery,
  GraduateStudentInput,
  ListAlumniQuery,
  UpdateAlumniInput,
} from "./alumni.schema";

function formatGraduation(doc: WithId<StudentDoc>) {
  const g = doc.graduation!;
  return {
    status: g.status,
    academicYearId: g.academicYearId.toHexString(),
    academicYear: g.academicYear,
    graduationYear: g.graduationYear,
    graduationDate: g.graduationDate,
    classId: g.classId.toHexString(),
    className: g.className,
    major: g.major ?? null,
    certificateNumber: g.certificateNumber ?? null,
    sklNumber: g.sklNumber ?? null,
    notes: g.notes ?? null,
    graduatedAt: g.graduatedAt,
  };
}

function formatAlumniItem(doc: WithId<StudentDoc>) {
  return {
    studentId: doc._id.toHexString(),
    nisn: doc.nisn,
    name: doc.name,
    gender: doc.gender,
    birthPlace: doc.birthPlace ?? null,
    tanggal_lahir: doc.tanggal_lahir,
    graduation: formatGraduation(doc),
  };
}

function formatAlumniDetail(doc: WithId<StudentDoc>) {
  return {
    ...formatAlumniItem(doc),
    parents: doc.parents ?? null,
    guardian: doc.guardian ?? null,
  };
}

function getTodayJakartaDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isMongoDuplicateError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  );
}

export async function getAllAlumni(db: Db, query: ListAlumniQuery) {
  const filter: AlumniListFilter = {};
  if (query.academicYearId) {
    filter.academicYearId = new ObjectId(query.academicYearId);
  }
  if (query.graduationYear) {
    filter.graduationYear = query.graduationYear;
  }
  if (query.classId) {
    filter.classId = new ObjectId(query.classId);
  }
  if (query.search) {
    filter.search = query.search;
  }

  const { items, total } = await listAlumni(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: items.map(formatAlumniItem),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getAlumniDetail(db: Db, studentIdParam: string) {
  const studentId = parseObjectId(studentIdParam, "studentId");
  const alumni = await findAlumniByStudentId(db, studentId);
  if (!alumni || !alumni.graduation) {
    throw new AppError(404, "ALUMNI_NOT_FOUND", "Data kelulusan siswa tidak ditemukan.");
  }

  return formatAlumniDetail(alumni);
}

export async function graduateStudent(
  db: Db,
  actorUserIdHex: string,
  input: GraduateStudentInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const studentId = new ObjectId(input.studentId);

  const student = await findStudentById(db, studentId);
  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }
  if (student.graduation?.status === "graduated") {
    throw new AppError(
      409,
      "ALREADY_GRADUATED",
      "Siswa ini sudah berstatus lulus sebagai alumni."
    );
  }

  const academicYear = input.academicYearId
    ? await findAcademicYearById(db, new ObjectId(input.academicYearId))
    : await findActiveAcademicYear(db);

  if (!academicYear) {
    throw new AppError(
      404,
      input.academicYearId ? "ACADEMIC_YEAR_NOT_FOUND" : "ACTIVE_ACADEMIC_YEAR_NOT_FOUND",
      input.academicYearId
        ? "Tahun ajaran tidak ditemukan."
        : "Tahun ajaran aktif tidak ditemukan."
    );
  }

  const resolvedClassId = input.classId
    ? new ObjectId(input.classId)
    : await findStudentEnrollmentClassId(db, student._id, academicYear._id);

  if (!resolvedClassId) {
    throw new AppError(
      404,
      "CLASS_NOT_FOUND",
      "Kelas asal siswa tidak ditemukan. Sertakan classId atau pastikan siswa terdaftar di kelas pada tahun ajaran tersebut."
    );
  }

  const classDoc = await findClassById(db, resolvedClassId);
  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas asal siswa tidak ditemukan.");
  }

  const duplicate = await findDuplicateCertificateOrSkl(db, {
    certificateNumber: input.certificateNumber,
    sklNumber: input.sklNumber,
    excludeStudentId: student._id,
  });
  if (duplicate) {
    throw new AppError(
      409,
      "DUPLICATE_CERTIFICATE_NUMBER",
      "Nomor ijazah atau nomor SKL sudah dipakai oleh alumni lain."
    );
  }

  const graduationDate = input.graduationDate ?? getTodayJakartaDate();
  const graduationYear = input.graduationYear ?? graduationDate.slice(0, 4);
  const now = new Date();

  let updated: WithId<StudentDoc> | null;
  try {
    updated = await graduateStudentRecord(db, student._id, student.userId, {
      status: "graduated",
      academicYearId: academicYear._id,
      academicYear: academicYear.year,
      graduationYear,
      graduationDate,
      classId: classDoc._id,
      className: classDoc.name,
      major: classDoc.major ?? null,
      certificateNumber: input.certificateNumber ?? null,
      sklNumber: input.sklNumber ?? null,
      notes: input.notes ?? null,
      graduatedAt: now,
      graduatedBy: actorUserId,
    });
  } catch (err) {
    if (isMongoDuplicateError(err)) {
      throw new AppError(
        409,
        "DUPLICATE_CERTIFICATE_NUMBER",
        "Nomor ijazah atau nomor SKL sudah dipakai oleh alumni lain."
      );
    }
    throw err;
  }

  if (!updated || !updated.graduation) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "alumni.graduate",
    `student:${student._id.toHexString()}`
  );

  return formatAlumniItem(updated);
}

export async function editAlumni(
  db: Db,
  actorUserIdHex: string,
  studentIdParam: string,
  input: UpdateAlumniInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const studentId = parseObjectId(studentIdParam, "studentId");

  const existing = await findAlumniByStudentId(db, studentId);
  if (!existing || !existing.graduation) {
    throw new AppError(404, "ALUMNI_NOT_FOUND", "Data kelulusan siswa tidak ditemukan.");
  }

  if (input.certificateNumber || input.sklNumber) {
    const duplicate = await findDuplicateCertificateOrSkl(db, {
      certificateNumber: input.certificateNumber,
      sklNumber: input.sklNumber,
      excludeStudentId: studentId,
    });
    if (duplicate) {
      throw new AppError(
        409,
        "DUPLICATE_CERTIFICATE_NUMBER",
        "Nomor ijazah atau nomor SKL sudah dipakai oleh alumni lain."
      );
    }
  }

  const setFields: Record<string, unknown> = {};
  if (input.graduationDate !== undefined) {
    setFields["graduation.graduationDate"] = input.graduationDate;
    if (input.graduationYear === undefined) {
      setFields["graduation.graduationYear"] = input.graduationDate.slice(0, 4);
    }
  }
  if (input.graduationYear !== undefined) {
    setFields["graduation.graduationYear"] = input.graduationYear;
  }
  if (input.certificateNumber !== undefined) {
    setFields["graduation.certificateNumber"] = input.certificateNumber;
  }
  if (input.sklNumber !== undefined) {
    setFields["graduation.sklNumber"] = input.sklNumber;
  }
  if (input.notes !== undefined) {
    setFields["graduation.notes"] = input.notes;
  }

  let updated: WithId<StudentDoc> | null;
  try {
    updated = await updateAlumniGraduationFields(db, studentId, setFields);
  } catch (err) {
    if (isMongoDuplicateError(err)) {
      throw new AppError(
        409,
        "DUPLICATE_CERTIFICATE_NUMBER",
        "Nomor ijazah atau nomor SKL sudah dipakai oleh alumni lain."
      );
    }
    throw err;
  }

  if (!updated || !updated.graduation) {
    throw new AppError(404, "ALUMNI_NOT_FOUND", "Data kelulusan siswa tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "alumni.update",
    `student:${studentId.toHexString()}`
  );

  return formatAlumniDetail(updated);
}

export async function getAlumniCertificate(
  db: Db,
  school: SchoolDoc,
  studentIdParam: string,
  query: GetAlumniCertificateQuery
) {
  const studentId = parseObjectId(studentIdParam, "studentId");
  const alumni = await findAlumniByStudentId(db, studentId);
  if (!alumni || !alumni.graduation) {
    throw new AppError(404, "ALUMNI_NOT_FOUND", "Data kelulusan siswa tidak ditemukan.");
  }

  const [latestReportCard, settings, schoolProfile] = await Promise.all([
    findLatestReportCardForStudent(db, studentId),
    findReportCardSettings(db),
    findSchoolProfile(db),
  ]);

  const g = alumni.graduation;
  return {
    type: query.type,
    school: formatDocumentSchool(school, schoolProfile),
    student: {
      studentId: alumni._id.toHexString(),
      nisn: alumni.nisn,
      name: alumni.name,
      gender: alumni.gender,
      birthPlace: alumni.birthPlace ?? null,
      tanggal_lahir: alumni.tanggal_lahir,
      parents: {
        fatherName: alumni.parents?.fatherName ?? null,
        motherName: alumni.parents?.motherName ?? null,
      },
    },
    graduation: {
      academicYear: g.academicYear,
      graduationYear: g.graduationYear,
      graduationDate: g.graduationDate,
      className: g.className,
      major: g.major ?? null,
      certificateNumber: g.certificateNumber ?? null,
      sklNumber: g.sklNumber ?? null,
      averageFinalScore: latestReportCard?.averageScore ?? null,
    },
    administration: {
      endorsementPlace: settings?.endorsementPlace ?? null,
      endorsementDate: settings?.endorsementDate ?? null,
      principalTitle: settings?.principalTitle ?? "Kepala Sekolah",
      principalName: settings?.principalName ?? null,
      principalNip: settings?.principalNip ?? null,
      principalSignature: settings?.principalSignature ?? null,
    },
  };
}

export async function printAlumniCertificate(
  db: Db,
  actorUserIdParam: string,
  school: SchoolDoc,
  studentIdParam: string,
  query: GetAlumniCertificateQuery
) {
  const cert = await getAlumniCertificate(db, school, studentIdParam, query);
  const actorUserId = new ObjectId(actorUserIdParam);

  await createAuditLog(
    db,
    actorUserId,
    "alumni.print",
    `student:${cert.student.studentId}`
  );

  return cert;
}
