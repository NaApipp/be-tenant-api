import { Db, ObjectId, WithId } from "mongodb";
import { Resend } from "resend";
import {
  GradeDoc,
  PromotionDecision,
  ReportCardAttendanceSummary,
  ReportCardDoc,
  ReportCardGradeWeights,
  ReportCardSettingsDoc,
  ReportCardSubjectEntry,
  ReportCardSubmissionItem,
  SchoolDoc,
  Semester,
  UserRole,
} from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import { formatDocumentSchool } from "../school-profile/school-profile.constants";
import { findSchoolProfile } from "../school-profile/school-profile.repository";
import {
  createAuditLog,
  createNotification,
  findAcademicYearById,
  findActiveAcademicYear,
  findAttendancesByClassAndStudents,
  findClassById,
  findClassesByHomeroomTeacher,
  findEnrollmentsByClassAndYear,
  findGradesForStudentsSubjectTerm,
  findReportCardById,
  findReportCardRelations,
  findReportCardSettings,
  findReportCardsByClassTerm,
  findSchedulesByClassTerm,
  findStudentByUserId,
  findStudentReportCards,
  findStudentsByIds,
  findSubjectById,
  findSubjectsByIds,
  findSubmissionsByClassTerm,
  findTeacherById,
  findTeacherByUserId,
  findTeachersByIds,
  findTeachingSchedule,
  findUserEmailById,
  forwardClassReportCardsToTu,
  listReportCards,
  markReportCardPrinted,
  markSubmissionsValidated,
  upsertReportCard,
  upsertReportCardSettings,
  upsertSubjectSubmission,
} from "./report-cards.repository";
import {
  HomeroomForwardInput,
  HomeroomSubmissionsQuery,
  HomeroomValidateInput,
  ListReportCardsQuery,
  MyReportCardsQuery,
  NotifyHomeroomInput,
  PrintClassReportCardsInput,
  PrintReportCardInput,
  SubmitSubjectGradesInput,
  UpdateReportCardSettingsInput,
} from "./report-cards.schema";

const DEFAULT_WEIGHTS: ReportCardGradeWeights = {
  tugas: 0.3,
  uts: 0.35,
  uas: 0.35,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function getPredicate(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "D";
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return round2(sum / nums.length);
}

function computeScoresFromGrades(
  studentGrades: WithId<GradeDoc>[],
  weights: ReportCardGradeWeights
): {
  tugasScore: number | null;
  utsScore: number | null;
  uasScore: number | null;
  finalScore: number;
  predicate: string;
} | null {
  if (studentGrades.length === 0) return null;

  const tugasScore = average(
    studentGrades.filter((g) => g.type === "tugas").map((g) => g.score)
  );
  const utsScore = average(
    studentGrades.filter((g) => g.type === "uts").map((g) => g.score)
  );
  const uasScore = average(
    studentGrades.filter((g) => g.type === "uas").map((g) => g.score)
  );

  let weightedSum = 0;
  let activeWeight = 0;

  if (tugasScore !== null && weights.tugas > 0) {
    weightedSum += tugasScore * weights.tugas;
    activeWeight += weights.tugas;
  }
  if (utsScore !== null && weights.uts > 0) {
    weightedSum += utsScore * weights.uts;
    activeWeight += weights.uts;
  }
  if (uasScore !== null && weights.uas > 0) {
    weightedSum += uasScore * weights.uas;
    activeWeight += weights.uas;
  }

  let finalScore: number;
  if (activeWeight > 0) {
    finalScore = round2(weightedSum / activeWeight);
  } else {
    finalScore = average(studentGrades.map((g) => g.score)) ?? 0;
  }

  return {
    tugasScore,
    utsScore,
    uasScore,
    finalScore,
    predicate: getPredicate(finalScore),
  };
}

async function resolveTerm(
  db: Db,
  academicYearIdHex?: string,
  semester?: Semester
): Promise<{
  academicYearId: ObjectId;
  year: string;
  semester: Semester;
}> {
  if (academicYearIdHex) {
    const academicYearId = parseObjectId(academicYearIdHex, "academicYearId");
    const yearDoc = await findAcademicYearById(db, academicYearId);
    if (!yearDoc) {
      throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
    }
    return {
      academicYearId: yearDoc._id,
      year: yearDoc.year,
      semester: semester ?? yearDoc.activeSemester,
    };
  }

  const activeYear = await findActiveAcademicYear(db);
  if (!activeYear) {
    throw new AppError(
      400,
      "ACTIVE_ACADEMIC_YEAR_NOT_FOUND",
      "Tidak ada tahun ajaran aktif. Silakan tentukan academicYearId."
    );
  }

  return {
    academicYearId: activeYear._id,
    year: activeYear.year,
    semester: semester ?? activeYear.activeSemester,
  };
}

async function assertHomeroomTeacher(
  db: Db,
  actorUserIdHex: string,
  classId: ObjectId
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(403, "FORBIDDEN", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const classDoc = await findClassById(db, classId);
  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  if (
    !classDoc.homeroomTeacherId ||
    !classDoc.homeroomTeacherId.equals(teacher._id)
  ) {
    throw new AppError(
      403,
      "NOT_HOMEROOM_TEACHER",
      "Anda bukan wali kelas untuk kelas ini."
    );
  }

  return { actorUserId, teacher, classDoc };
}

type AdministrationOverride = {
  endorsementPlace?: string;
  endorsementDate?: string;
  principalTitle?: string;
  principalName?: string;
  principalNip?: string;
  principalSignature?: string;
};

function formatAdministration(
  settings: WithId<ReportCardSettingsDoc> | null,
  override?: AdministrationOverride
) {
  return {
    endorsementPlace:
      override?.endorsementPlace ?? settings?.endorsementPlace ?? null,
    endorsementDate:
      override?.endorsementDate ?? settings?.endorsementDate ?? null,
    principalTitle:
      override?.principalTitle ?? settings?.principalTitle ?? "Kepala Sekolah",
    principalName: override?.principalName ?? settings?.principalName ?? null,
    principalNip: override?.principalNip ?? settings?.principalNip ?? null,
    principalSignature:
      override?.principalSignature ?? settings?.principalSignature ?? null,
  };
}

const ROMAN_GRADES = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
] as const;

/**
 * Menghitung tingkat kelas berikutnya secara otomatis dari `class.grade`
 * (mendukung angka "1"-"11" maupun Romawi "I"-"XI").
 */
function inferNextGrade(currentGrade?: string | null): string | null {
  if (!currentGrade) return null;
  const trimmed = currentGrade.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    if (num >= 1 && num < 12) {
      return String(num + 1);
    }
    return null;
  }

  const upper = trimmed.toUpperCase();
  const romanIndex = ROMAN_GRADES.indexOf(
    upper as (typeof ROMAN_GRADES)[number]
  );
  if (romanIndex >= 0 && romanIndex < ROMAN_GRADES.length - 1) {
    return ROMAN_GRADES[romanIndex + 1];
  }

  return null;
}

function resolvePromotedToGrade(
  decision: PromotionDecision | undefined,
  explicitGrade: string | undefined,
  currentGrade?: string | null
): string | null {
  if (decision !== "naik_kelas") return null;
  return explicitGrade ?? inferNextGrade(currentGrade);
}

async function enrichReportCards(
  db: Db,
  docs: WithId<ReportCardDoc>[],
  school?: SchoolDoc,
  adminOverride?: AdministrationOverride
) {
  if (docs.length === 0) return [];

  const [{ studentDocs, classDocs, academicYearDocs, teacherDocs }, settings, schoolProfile] =
    await Promise.all([
      findReportCardRelations(db, docs),
      findReportCardSettings(db),
      findSchoolProfile(db),
    ]);

  const studentMap = new Map(studentDocs.map((s) => [s._id.toHexString(), s]));
  const classMap = new Map(classDocs.map((c) => [c._id.toHexString(), c]));
  const academicYearMap = new Map(
    academicYearDocs.map((y) => [y._id.toHexString(), y])
  );
  const teacherMap = new Map(teacherDocs.map((t) => [t._id.toHexString(), t]));
  const administration = formatAdministration(settings, adminOverride);

  return docs.map((doc) => {
    const student = studentMap.get(doc.studentId.toHexString());
    const classDoc = classMap.get(doc.classId.toHexString());
    const academicYear = academicYearMap.get(doc.academicYearId.toHexString());
    const homeroomTeacher = teacherMap.get(doc.homeroomTeacherId.toHexString());

    return {
      id: doc._id.toHexString(),
      status: doc.status,
      semester: doc.semester,
      averageScore: doc.averageScore,
      totalSubjects: doc.subjects.length,
      homeroomNotes: doc.homeroomNotes ?? null,
      promotionDecision: doc.promotionDecision ?? null,
      promotedToGrade: resolvePromotedToGrade(
        doc.promotionDecision,
        doc.promotedToGrade,
        classDoc?.grade
      ),
      printCount: doc.printCount ?? 0,
      school: school ? formatDocumentSchool(school, schoolProfile) : undefined,
      administration,
      academicYear: academicYear
        ? {
            id: academicYear._id.toHexString(),
            year: academicYear.year,
            activeSemester: academicYear.activeSemester,
          }
        : null,
      class: classDoc
        ? {
            id: classDoc._id.toHexString(),
            name: classDoc.name,
            grade: classDoc.grade,
            major: classDoc.major ?? null,
          }
        : null,
      homeroomTeacher: homeroomTeacher
        ? {
            id: homeroomTeacher._id.toHexString(),
            nip: homeroomTeacher.nip ?? null,
            name: homeroomTeacher.name,
          }
        : null,
      student: student
        ? {
            id: student._id.toHexString(),
            nisn: student.nisn,
            name: student.name,
            gender: student.gender,
            tanggal_lahir: student.tanggal_lahir,
            birthPlace: student.birthPlace ?? null,
            religion: student.religion ?? null,
            childOrder: student.childOrder ?? null,
            familyStatus: student.familyStatus ?? null,
            address: student.address ?? null,
            phone: student.phone ?? null,
            admission: student.admission ?? null,
            previousEducation: student.previousEducation ?? null,
            parents: student.parents ?? null,
            guardian: student.guardian ?? null,
          }
        : null,
      subjects: doc.subjects.map((sub) => ({
        subjectId: sub.subjectId.toHexString(),
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        teacherId: sub.teacherId.toHexString(),
        teacherName: sub.teacherName,
        tugasScore: sub.tugasScore,
        utsScore: sub.utsScore,
        uasScore: sub.uasScore,
        finalScore: sub.finalScore,
        predicate: sub.predicate,
        description: sub.description ?? null,
      })),
      attendanceSummary: doc.attendanceSummary,
      workflow: {
        validatedAt: doc.validatedAt,
        forwardedAt: doc.forwardedAt ?? null,
        printedAt: doc.printedAt ?? null,
        publishedAt: doc.publishedAt ?? null,
      },
      createdAt: doc.createdAt ?? null,
      updatedAt: doc.updatedAt ?? null,
    };
  });
}

export async function submitSubjectGrades(
  db: Db,
  actorUserIdHex: string,
  input: SubmitSubjectGradesInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(403, "FORBIDDEN", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const classId = parseObjectId(input.classId, "classId");
  const subjectId = parseObjectId(input.subjectId, "subjectId");
  const term = await resolveTerm(db, input.academicYearId, input.semester);

  const [classDoc, subjectDoc, teachingSchedule] = await Promise.all([
    findClassById(db, classId),
    findSubjectById(db, subjectId),
    findTeachingSchedule(db, {
      academicYearId: term.academicYearId,
      semester: term.semester,
      classId,
      subjectId,
      teacherId: teacher._id,
    }),
  ]);

  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }
  if (!subjectDoc) {
    throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }
  if (!teachingSchedule) {
    throw new AppError(
      403,
      "NOT_TEACHING_SUBJECT",
      "Anda tidak terdaftar mengajar mata pelajaran ini pada kelas dan semester tersebut."
    );
  }

  const existingReportCards = await findReportCardsByClassTerm(
    db,
    classId,
    term.academicYearId,
    term.semester
  );
  if (
    existingReportCards.some(
      (rc) => rc.status === "forwarded_to_tu" || rc.status === "published"
    )
  ) {
    throw new AppError(
      409,
      "REPORT_CARD_LOCKED",
      "E-Rapor kelas ini sudah diteruskan ke TU atau diterbitkan sehingga nilai tidak dapat diubah."
    );
  }

  const enrollments = await findEnrollmentsByClassAndYear(
    db,
    classId,
    term.academicYearId
  );
  if (enrollments.length === 0) {
    throw new AppError(400, "EMPTY_CLASS", "Belum ada siswa yang terdaftar di kelas ini.");
  }

  const studentIds = enrollments.map((e) => e.studentId);
  const [students, grades] = await Promise.all([
    findStudentsByIds(db, studentIds),
    findGradesForStudentsSubjectTerm(db, {
      studentIds,
      subjectId,
      academicYearId: term.academicYearId,
      semester: term.semester,
    }),
  ]);

  const studentMap = new Map(students.map((s) => [s._id.toHexString(), s]));
  const gradesByStudent = new Map<string, WithId<GradeDoc>[]>();
  for (const g of grades) {
    const key = g.studentId.toHexString();
    const arr = gradesByStudent.get(key) ?? [];
    arr.push(g);
    gradesByStudent.set(key, arr);
  }

  const descriptionMap = new Map<string, string>();
  for (const d of input.descriptions ?? []) {
    descriptionMap.set(d.studentId, d.description);
  }

  const weights = input.weights ?? DEFAULT_WEIGHTS;
  const missingStudents: string[] = [];
  const items: ReportCardSubmissionItem[] = [];

  for (const sid of studentIds) {
    const sidHex = sid.toHexString();
    const studentGrades = gradesByStudent.get(sidHex) ?? [];
    const computed = computeScoresFromGrades(studentGrades, weights);
    if (!computed) {
      const st = studentMap.get(sidHex);
      missingStudents.push(st ? `${st.name} (${st.nisn})` : sidHex);
      continue;
    }

    items.push({
      studentId: sid,
      tugasScore: computed.tugasScore,
      utsScore: computed.utsScore,
      uasScore: computed.uasScore,
      finalScore: computed.finalScore,
      predicate: computed.predicate,
      description: descriptionMap.get(sidHex),
    });
  }

  if (missingStudents.length > 0) {
    throw new AppError(
      400,
      "MISSING_GRADES",
      `Nilai belum lengkap untuk siswa: ${missingStudents.join(", ")}.`
    );
  }

  const now = new Date();
  const submission = await upsertSubjectSubmission(db, {
    academicYearId: term.academicYearId,
    semester: term.semester,
    classId,
    subjectId,
    teacherId: teacher._id,
    submittedBy: actorUserId,
    status: "submitted",
    weights,
    items,
    submittedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARD_SUBJECT_SUBMITTED",
    `report_card_submissions:${submission._id.toHexString()}`
  );

  return {
    id: submission._id.toHexString(),
    status: submission.status,
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    class: {
      id: classDoc._id.toHexString(),
      name: classDoc.name,
      grade: classDoc.grade,
      major: classDoc.major ?? null,
    },
    subject: {
      id: subjectDoc._id.toHexString(),
      code: subjectDoc.code,
      name: subjectDoc.name,
    },
    teacher: {
      id: teacher._id.toHexString(),
      name: teacher.name,
    },
    weights: submission.weights,
    submittedAt: submission.submittedAt,
    totalStudents: submission.items.length,
    items: submission.items.map((item) => {
      const st = studentMap.get(item.studentId.toHexString());
      return {
        studentId: item.studentId.toHexString(),
        studentName: st?.name ?? null,
        nisn: st?.nisn ?? null,
        tugasScore: item.tugasScore,
        utsScore: item.utsScore,
        uasScore: item.uasScore,
        finalScore: item.finalScore,
        predicate: item.predicate,
        description: item.description ?? null,
      };
    }),
  };
}

export async function getHomeroomSubmissions(
  db: Db,
  actorUserIdHex: string,
  query: HomeroomSubmissionsQuery
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(403, "FORBIDDEN", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const term = await resolveTerm(db, query.academicYearId, query.semester);
  let targetClassId: ObjectId;

  if (query.classId) {
    targetClassId = parseObjectId(query.classId, "classId");
    await assertHomeroomTeacher(db, actorUserIdHex, targetClassId);
  } else {
    const homeroomClasses = await findClassesByHomeroomTeacher(
      db,
      teacher._id,
      term.academicYearId
    );
    if (homeroomClasses.length === 0) {
      throw new AppError(
        403,
        "NOT_HOMEROOM_TEACHER",
        "Anda tidak terdaftar sebagai wali kelas pada tahun ajaran tersebut."
      );
    }
    targetClassId = homeroomClasses[0]._id;
  }

  const [classDoc, schedules, submissions, enrollments] = await Promise.all([
    findClassById(db, targetClassId),
    findSchedulesByClassTerm(db, targetClassId, term.academicYearId, term.semester),
    findSubmissionsByClassTerm(db, targetClassId, term.academicYearId, term.semester),
    findEnrollmentsByClassAndYear(db, targetClassId, term.academicYearId),
  ]);

  const subjectIdsMap = new Map<string, ObjectId>();
  const teacherIdsMap = new Map<string, ObjectId>();
  const scheduledTeacherBySubject = new Map<string, ObjectId>();

  for (const s of schedules) {
    const subHex = s.subjectId.toHexString();
    subjectIdsMap.set(subHex, s.subjectId);
    teacherIdsMap.set(s.teacherId.toHexString(), s.teacherId);
    if (!scheduledTeacherBySubject.has(subHex)) {
      scheduledTeacherBySubject.set(subHex, s.teacherId);
    }
  }
  for (const sub of submissions) {
    subjectIdsMap.set(sub.subjectId.toHexString(), sub.subjectId);
    teacherIdsMap.set(sub.teacherId.toHexString(), sub.teacherId);
  }

  const studentIds = enrollments.map((e) => e.studentId);
  const [subjects, teachers, students] = await Promise.all([
    findSubjectsByIds(db, Array.from(subjectIdsMap.values())),
    findTeachersByIds(db, Array.from(teacherIdsMap.values())),
    findStudentsByIds(db, studentIds),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teachers.map((t) => [t._id.toHexString(), t]));
  const studentMap = new Map(students.map((s) => [s._id.toHexString(), s]));
  const submissionBySubject = new Map(
    submissions.map((sub) => [sub.subjectId.toHexString(), sub])
  );

  const subjectEntries = Array.from(subjectIdsMap.keys()).map((subHex) => {
    const subDoc = subjectMap.get(subHex);
    const submission = submissionBySubject.get(subHex);
    const teacherIdObj =
      submission?.teacherId ?? scheduledTeacherBySubject.get(subHex);
    const teacherDoc = teacherIdObj
      ? teacherMap.get(teacherIdObj.toHexString())
      : undefined;

    return {
      subject: subDoc
        ? {
            id: subDoc._id.toHexString(),
            code: subDoc.code,
            name: subDoc.name,
          }
        : null,
      teacher: teacherDoc
        ? {
            id: teacherDoc._id.toHexString(),
            nip: teacherDoc.nip ?? null,
            name: teacherDoc.name,
          }
        : null,
      submissionStatus: submission ? submission.status : "pending",
      submissionId: submission ? submission._id.toHexString() : null,
      submittedAt: submission?.submittedAt ?? null,
      validatedAt: submission?.validatedAt ?? null,
      items: submission
        ? submission.items.map((item) => {
            const st = studentMap.get(item.studentId.toHexString());
            return {
              studentId: item.studentId.toHexString(),
              studentName: st?.name ?? null,
              nisn: st?.nisn ?? null,
              tugasScore: item.tugasScore,
              utsScore: item.utsScore,
              uasScore: item.uasScore,
              finalScore: item.finalScore,
              predicate: item.predicate,
              description: item.description ?? null,
            };
          })
        : [],
    };
  });

  return {
    class: classDoc
      ? {
          id: classDoc._id.toHexString(),
          name: classDoc.name,
          grade: classDoc.grade,
          major: classDoc.major ?? null,
        }
      : null,
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    totalStudents: enrollments.length,
    totalScheduledSubjects: subjectIdsMap.size,
    totalSubmittedSubjects: submissions.length,
    subjects: subjectEntries,
  };
}

export async function validateHomeroomReportCards(
  db: Db,
  actorUserIdHex: string,
  input: HomeroomValidateInput
) {
  const classId = parseObjectId(input.classId, "classId");
  const { actorUserId, teacher, classDoc } = await assertHomeroomTeacher(
    db,
    actorUserIdHex,
    classId
  );
  const term = await resolveTerm(db, input.academicYearId, input.semester);

  const existingReportCards = await findReportCardsByClassTerm(
    db,
    classId,
    term.academicYearId,
    term.semester
  );
  const lockedStudentIds = new Set(
    existingReportCards
      .filter((rc) => rc.status === "forwarded_to_tu" || rc.status === "published")
      .map((rc) => rc.studentId.toHexString())
  );

  const requestedStudentIds = (input.studentNotes ?? []).map((n) => n.studentId);
  if (requestedStudentIds.some((sid) => lockedStudentIds.has(sid))) {
    throw new AppError(
      409,
      "REPORT_CARD_LOCKED",
      "E-Rapor sebagian siswa yang dipilih sudah diteruskan ke TU atau diterbitkan."
    );
  }

  const [submissions, enrollments] = await Promise.all([
    findSubmissionsByClassTerm(db, classId, term.academicYearId, term.semester),
    findEnrollmentsByClassAndYear(db, classId, term.academicYearId),
  ]);

  if (submissions.length === 0) {
    throw new AppError(
      400,
      "NO_SUBJECT_SUBMISSIONS",
      "Belum ada nilai mata pelajaran yang dikirim oleh guru mapel untuk kelas ini."
    );
  }
  if (enrollments.length === 0) {
    throw new AppError(400, "EMPTY_CLASS", "Belum ada siswa terdaftar di kelas ini.");
  }

  const studentIds = enrollments.map((e) => e.studentId);
  const subjectIds = submissions.map((s) => s.subjectId);
  const teacherIds = submissions.map((s) => s.teacherId);

  const [subjects, teachers, attendances] = await Promise.all([
    findSubjectsByIds(db, subjectIds),
    findTeachersByIds(db, teacherIds),
    findAttendancesByClassAndStudents(db, classId, studentIds),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teachers.map((t) => [t._id.toHexString(), t]));

  const attendanceByStudent = new Map<string, ReportCardAttendanceSummary>();
  for (const sid of studentIds) {
    attendanceByStudent.set(sid.toHexString(), {
      hadir: 0,
      izin: 0,
      sakit: 0,
      alpa: 0,
      total: 0,
    });
  }
  for (const att of attendances) {
    const summary = attendanceByStudent.get(att.studentId.toHexString());
    if (summary) {
      summary[att.status] += 1;
      summary.total += 1;
    }
  }

  const notesByStudent = new Map<string, string>();
  const promotionByStudent = new Map<string, PromotionDecision>();
  const promotedToGradeByStudent = new Map<string, string>();
  for (const n of input.studentNotes ?? []) {
    if (n.homeroomNotes !== undefined) {
      notesByStudent.set(n.studentId, n.homeroomNotes);
    }
    if (n.promotionDecision !== undefined) {
      promotionByStudent.set(n.studentId, n.promotionDecision);
    }
    if (n.promotedToGrade !== undefined) {
      promotedToGradeByStudent.set(n.studentId, n.promotedToGrade);
    }
  }

  const now = new Date();
  const savedReportCards: WithId<ReportCardDoc>[] = [];

  for (const sid of studentIds) {
    const sidHex = sid.toHexString();
    if (lockedStudentIds.has(sidHex)) {
      continue;
    }
    const subjectEntries: ReportCardSubjectEntry[] = [];

    for (const sub of submissions) {
      const item = sub.items.find((i) => i.studentId.equals(sid));
      if (!item) continue;

      const subjectDoc = subjectMap.get(sub.subjectId.toHexString());
      const teacherDoc = teacherMap.get(sub.teacherId.toHexString());

      subjectEntries.push({
        subjectId: sub.subjectId,
        subjectCode: subjectDoc?.code ?? "-",
        subjectName: subjectDoc?.name ?? "Mata Pelajaran",
        teacherId: sub.teacherId,
        teacherName: teacherDoc?.name ?? "Guru",
        tugasScore: item.tugasScore,
        utsScore: item.utsScore,
        uasScore: item.uasScore,
        finalScore: item.finalScore,
        predicate: item.predicate,
        description: item.description,
      });
    }

    const avgScore =
      subjectEntries.length > 0
        ? round2(
            subjectEntries.reduce((sum, s) => sum + s.finalScore, 0) /
              subjectEntries.length
          )
        : 0;

    const saved = await upsertReportCard(db, {
      studentId: sid,
      classId,
      academicYearId: term.academicYearId,
      semester: term.semester,
      homeroomTeacherId: teacher._id,
      status: "validated",
      subjects: subjectEntries,
      averageScore: avgScore,
      attendanceSummary: attendanceByStudent.get(sidHex) ?? {
        hadir: 0,
        izin: 0,
        sakit: 0,
        alpa: 0,
        total: 0,
      },
      homeroomNotes: notesByStudent.get(sidHex),
      promotionDecision: promotionByStudent.get(sidHex),
      promotedToGrade:
        promotionByStudent.get(sidHex) === "naik_kelas"
          ? promotedToGradeByStudent.get(sidHex)
          : undefined,
      validatedBy: actorUserId,
      validatedAt: now,
      printCount: 0,
    });

    savedReportCards.push(saved);
  }

  if (savedReportCards.length === 0) {
    throw new AppError(
      409,
      "REPORT_CARD_LOCKED",
      "Seluruh E-Rapor siswa di kelas ini sudah diteruskan ke TU atau diterbitkan."
    );
  }

  await markSubmissionsValidated(
    db,
    submissions.map((s) => s._id),
    actorUserId,
    now
  );

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARDS_VALIDATED",
    `class:${classDoc._id.toHexString()}:${term.academicYearId.toHexString()}:${term.semester}`
  );

  return {
    class: {
      id: classDoc._id.toHexString(),
      name: classDoc.name,
      grade: classDoc.grade,
      major: classDoc.major ?? null,
    },
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    validatedSubjectsCount: submissions.length,
    validatedStudentsCount: savedReportCards.length,
    validatedAt: now,
    status: "validated",
  };
}

export async function forwardHomeroomToTu(
  db: Db,
  actorUserIdHex: string,
  input: HomeroomForwardInput
) {
  const classId = parseObjectId(input.classId, "classId");
  const { actorUserId, classDoc } = await assertHomeroomTeacher(
    db,
    actorUserIdHex,
    classId
  );
  const term = await resolveTerm(db, input.academicYearId, input.semester);

  const reportCards = await findReportCardsByClassTerm(
    db,
    classId,
    term.academicYearId,
    term.semester
  );
  if (reportCards.length === 0) {
    throw new AppError(
      400,
      "REPORT_CARDS_NOT_VALIDATED",
      "E-Rapor kelas ini belum divalidasi oleh wali kelas."
    );
  }

  const hasValidated = reportCards.some((rc) => rc.status === "validated");
  if (!hasValidated) {
    throw new AppError(
      409,
      "ALREADY_FORWARDED",
      "Semua E-Rapor kelas ini sudah diteruskan ke TU."
    );
  }

  const now = new Date();
  const modifiedCount = await forwardClassReportCardsToTu(db, {
    classId,
    academicYearId: term.academicYearId,
    semester: term.semester,
    forwardedBy: actorUserId,
    forwardedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARDS_FORWARDED_TO_TU",
    `class:${classDoc._id.toHexString()}:${term.academicYearId.toHexString()}:${term.semester}`
  );

  return {
    class: {
      id: classDoc._id.toHexString(),
      name: classDoc.name,
      grade: classDoc.grade,
      major: classDoc.major ?? null,
    },
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    forwardedCount: modifiedCount,
    forwardedAt: now,
    status: "forwarded_to_tu",
  };
}

export async function getAllReportCards(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListReportCardsQuery
) {
  let classIdsFilter: ObjectId[] | undefined;

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, new ObjectId(actor.userIdHex));
    if (!teacher) {
      return {
        items: [],
        meta: { page: query.page, limit: query.limit, total: 0 },
      };
    }
    const homeroomClasses = await findClassesByHomeroomTeacher(db, teacher._id);
    classIdsFilter = homeroomClasses.map((c) => c._id);
  }

  const classIdObj = query.classId
    ? parseObjectId(query.classId, "classId")
    : undefined;

  if (
    classIdsFilter &&
    classIdObj &&
    !classIdsFilter.some((id) => id.equals(classIdObj))
  ) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda hanya dapat melihat E-Rapor untuk kelas yang Anda ampu sebagai wali kelas."
    );
  }

  const { items, total } = await listReportCards(
    db,
    {
      classId: classIdObj,
      classIds: classIdsFilter,
      academicYearId: query.academicYearId
        ? parseObjectId(query.academicYearId, "academicYearId")
        : undefined,
      semester: query.semester,
      status: query.status,
      studentId: query.studentId
        ? parseObjectId(query.studentId, "studentId")
        : undefined,
      search: query.search,
    },
    { page: query.page, limit: query.limit }
  );

  const enriched = await enrichReportCards(db, items);
  return {
    items: enriched,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getMyReportCards(
  db: Db,
  actorUserIdHex: string,
  query: MyReportCardsQuery,
  school?: SchoolDoc
) {
  const student = await findStudentByUserId(db, new ObjectId(actorUserIdHex));
  if (!student) {
    throw new AppError(
      404,
      "STUDENT_NOT_FOUND",
      "Profil siswa untuk akun ini tidak ditemukan."
    );
  }

  const docs = await findStudentReportCards(
    db,
    student._id,
    query.academicYearId
      ? parseObjectId(query.academicYearId, "academicYearId")
      : undefined,
    query.semester
  );

  return enrichReportCards(db, docs, school);
}

export async function getReportCardDetail(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  idHex: string,
  school?: SchoolDoc
) {
  const id = parseObjectId(idHex, "id");
  const doc = await findReportCardById(db, id);
  if (!doc) {
    throw new AppError(404, "REPORT_CARD_NOT_FOUND", "E-Rapor tidak ditemukan.");
  }

  if (actor.role === "student") {
    const student = await findStudentByUserId(db, new ObjectId(actor.userIdHex));
    if (!student || !doc.studentId.equals(student._id)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Anda hanya dapat mengakses E-Rapor milik Anda sendiri."
      );
    }
    if (doc.status !== "published") {
      throw new AppError(
        403,
        "REPORT_CARD_NOT_PUBLISHED",
        "E-Rapor Anda belum diterbitkan oleh TU."
      );
    }
  } else if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, new ObjectId(actor.userIdHex));
    if (!teacher || !doc.homeroomTeacherId.equals(teacher._id)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Anda bukan wali kelas untuk E-Rapor ini."
      );
    }
  }

  const [enriched] = await enrichReportCards(db, [doc], school);
  return enriched;
}

export async function getReportCardSettings(db: Db) {
  const settings = await findReportCardSettings(db);
  return {
    raporMode: settings?.raporMode ?? "semester",
    assessmentDeadline: settings?.assessmentDeadline ?? null,
    ...formatAdministration(settings),
    updatedAt: settings?.updatedAt ?? null,
  };
}

export async function updateReportCardSettings(
  db: Db,
  actorUserIdHex: string,
  input: UpdateReportCardSettingsInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const { academicYearId: _ay, semester: _sem, ...settingsData } = input;
  const updated = await upsertReportCardSettings(db, settingsData, actorUserId);

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARD_SETTINGS_UPDATED",
    `report_card_settings:${updated._id.toHexString()}`
  );

  return {
    raporMode: updated.raporMode ?? "semester",
    assessmentDeadline: updated.assessmentDeadline ?? null,
    ...formatAdministration(updated),
    updatedAt: updated.updatedAt ?? null,
  };
}

export async function printReportCardByHomeroom(
  db: Db,
  actorUserIdHex: string,
  idHex: string,
  input?: PrintReportCardInput,
  school?: SchoolDoc
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(403, "FORBIDDEN", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const id = parseObjectId(idHex, "id");
  const existing = await findReportCardById(db, id);
  if (!existing) {
    throw new AppError(404, "REPORT_CARD_NOT_FOUND", "E-Rapor tidak ditemukan.");
  }

  if (!existing.homeroomTeacherId.equals(teacher._id)) {
    throw new AppError(
      403,
      "NOT_HOMEROOM_TEACHER",
      "Hanya wali kelas dari siswa ini yang dapat mencetak E-Rapor."
    );
  }

  const now = new Date();
  const updated = await markReportCardPrinted(db, id, actorUserId, now);
  if (!updated) {
    throw new AppError(404, "REPORT_CARD_NOT_FOUND", "E-Rapor tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARD_PRINTED",
    `report_cards:${updated._id.toHexString()}`
  );

  const [enriched] = await enrichReportCards(db, [updated], school, input);
  return enriched;
}

export async function printClassReportCardsByHomeroom(
  db: Db,
  actorUserIdHex: string,
  classIdHex: string,
  input?: PrintClassReportCardsInput,
  school?: SchoolDoc
) {
  const classId = parseObjectId(classIdHex, "classId");
  const { actorUserId, classDoc } = await assertHomeroomTeacher(
    db,
    actorUserIdHex,
    classId
  );

  const term = await resolveTerm(db, input?.academicYearId, input?.semester);
  const docs = await findReportCardsByClassTerm(
    db,
    classId,
    term.academicYearId,
    term.semester
  );

  if (docs.length === 0) {
    throw new AppError(
      409,
      "NO_PRINTABLE_REPORT_CARDS",
      "E-Rapor kelas ini belum divalidasi oleh wali kelas."
    );
  }

  const now = new Date();
  const updatedDocs: WithId<ReportCardDoc>[] = [];
  for (const doc of docs) {
    const updated = await markReportCardPrinted(db, doc._id, actorUserId, now);
    if (updated) updatedDocs.push(updated);
  }

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARDS_CLASS_PRINTED",
    `class:${classDoc._id.toHexString()}:${term.academicYearId.toHexString()}:${term.semester}`
  );

  const items = await enrichReportCards(db, updatedDocs, school, input);
  return {
    class: {
      id: classDoc._id.toHexString(),
      name: classDoc.name,
      grade: classDoc.grade,
      major: classDoc.major ?? null,
    },
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    totalPrinted: items.length,
    printedAt: now,
    items,
  };
}

export async function notifyHomeroomTeacher(
  db: Db,
  actorUserIdHex: string,
  actorRole: UserRole,
  input: NotifyHomeroomInput,
  school?: SchoolDoc
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const classId = parseObjectId(input.classId, "classId");
  const classDoc = await findClassById(db, classId);
  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }
  if (!classDoc.homeroomTeacherId) {
    throw new AppError(
      400,
      "HOMEROOM_NOT_ASSIGNED",
      "Kelas ini belum memiliki wali kelas."
    );
  }

  const homeroomTeacher = await findTeacherById(db, classDoc.homeroomTeacherId);
  if (!homeroomTeacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Data wali kelas tidak ditemukan.");
  }

  const term = await resolveTerm(db, input.academicYearId, input.semester);

  let subjectDoc: { _id: ObjectId; code: string; name: string } | null = null;
  if (input.subjectId) {
    const subjectId = parseObjectId(input.subjectId, "subjectId");
    const foundSubject = await findSubjectById(db, subjectId);
    if (!foundSubject) {
      throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
    }
    subjectDoc = {
      _id: foundSubject._id,
      code: foundSubject.code,
      name: foundSubject.name,
    };
  }

  if (actorRole === "teacher") {
    const actorTeacher = await findTeacherByUserId(db, actorUserId);
    if (!actorTeacher) {
      throw new AppError(403, "FORBIDDEN", "Profil guru untuk akun ini tidak ditemukan.");
    }
    const isHomeroom = homeroomTeacher._id.equals(actorTeacher._id);
    if (!isHomeroom) {
      const classSchedules = await findSchedulesByClassTerm(
        db,
        classId,
        term.academicYearId,
        term.semester
      );
      const teachesInClass = classSchedules.some((s) => {
        if (!s.teacherId.equals(actorTeacher._id)) return false;
        return subjectDoc ? s.subjectId.equals(subjectDoc._id) : true;
      });
      if (!teachesInClass) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda tidak mengajar di kelas/mata pelajaran ini."
        );
      }
    }
  }

  const title = subjectDoc
    ? `Pengajuan Nilai E-Rapor: ${subjectDoc.name} (${classDoc.name})`
    : `Pengingat E-Rapor Kelas ${classDoc.name}`;

  const defaultMessage = subjectDoc
    ? `Nilai mata pelajaran ${subjectDoc.name} untuk kelas ${classDoc.name} (${term.year} - ${term.semester}) telah dikirim dan menunggu validasi wali kelas.`
    : `Mohon segera memeriksa dan memvalidasi E-Rapor kelas ${classDoc.name} (${term.year} - ${term.semester}).`;

  const message = input.message ?? defaultMessage;
  const now = new Date();

  const notification = await createNotification(db, {
    recipientUserId: homeroomTeacher.userId,
    senderUserId: actorUserId,
    type: "report_card_notify",
    title,
    message,
    data: {
      classId: classDoc._id,
      className: classDoc.name,
      academicYearId: term.academicYearId,
      academicYear: term.year,
      semester: term.semester,
      ...(subjectDoc
        ? { subjectId: subjectDoc._id, subjectName: subjectDoc.name }
        : {}),
    },
    isRead: false,
    createdAt: now,
  });

  let emailSent = false;
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    const recipientEmail = await findUserEmailById(db, homeroomTeacher.userId);
    if (recipientEmail) {
      try {
        const resend = new Resend(resendApiKey);
        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || "SIMS <no-reply@resend.dev>",
          to: recipientEmail,
          subject: school?.name ? `[${school.name}] ${title}` : title,
          text: `Yth. ${homeroomTeacher.name},\n\n${message}\n\nSalam,\nSIMS`,
        });
        emailSent = true;
      } catch {
        emailSent = false;
      }
    }
  }

  await createAuditLog(
    db,
    actorUserId,
    "REPORT_CARD_HOMEROOM_NOTIFIED",
    `class:${classDoc._id.toHexString()}:${term.academicYearId.toHexString()}:${term.semester}`
  );

  return {
    notificationId: notification._id.toHexString(),
    class: {
      id: classDoc._id.toHexString(),
      name: classDoc.name,
      grade: classDoc.grade,
      major: classDoc.major ?? null,
    },
    homeroomTeacher: {
      id: homeroomTeacher._id.toHexString(),
      userId: homeroomTeacher.userId.toHexString(),
      name: homeroomTeacher.name,
    },
    academicYearId: term.academicYearId.toHexString(),
    academicYear: term.year,
    semester: term.semester,
    ...(subjectDoc
      ? {
          subject: {
            id: subjectDoc._id.toHexString(),
            code: subjectDoc.code,
            name: subjectDoc.name,
          },
        }
      : {}),
    title,
    message,
    emailSent,
    createdAt: now,
  };
}
