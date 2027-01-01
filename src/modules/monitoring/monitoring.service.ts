import { Db, ObjectId } from "mongodb";
import {
  GradeType,
  NotificationDoc,
  Semester,
} from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createAuditLog,
  findAcademicYearById,
  findActiveAcademicYear,
  findAllClasses,
  findClassById,
  findClassesByIds,
  findEnrollmentsByClassesAndYear,
  findGradesByTerm,
  findReportCardSettings,
  findSchedulesByTerm,
  findStudentsByIds,
  findSubjectById,
  findSubjectsByIds,
  findSubmissionForClassSubject,
  findSubmissionsByTerm,
  findTeachersByIds,
  insertNotifications,
} from "./monitoring.repository";
import {
  MonitoringOverviewQuery,
  MonitoringSubjectScoresQuery,
  SendMonitoringRemindersInput,
} from "./monitoring.schema";

const DEFAULT_WEIGHTS = {
  tugas: 0.3,
  uts: 0.35,
  uas: 0.35,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return round2(nums.reduce((acc, n) => acc + n, 0) / nums.length);
}

async function resolveTerm(
  db: Db,
  academicYearIdParam?: string,
  semesterParam?: Semester
): Promise<{
  academicYearId: ObjectId;
  academicYear: string;
  semester: Semester;
}> {
  const yearDoc = academicYearIdParam
    ? await findAcademicYearById(
        db,
        parseObjectId(academicYearIdParam, "academicYearId")
      )
    : await findActiveAcademicYear(db);

  if (!yearDoc) {
    throw new AppError(
      404,
      "ACADEMIC_YEAR_NOT_FOUND",
      academicYearIdParam
        ? "Tahun ajaran tidak ditemukan."
        : "Tidak ada tahun ajaran aktif."
    );
  }

  return {
    academicYearId: yearDoc._id,
    academicYear: yearDoc.year,
    semester: semesterParam ?? yearDoc.activeSemester,
  };
}

export async function getAssessmentMonitoringOverview(
  db: Db,
  query: MonitoringOverviewQuery
) {
  const term = await resolveTerm(db, query.academicYearId, query.semester);
  const [settings, classes, schedules, submissions] = await Promise.all([
    findReportCardSettings(db),
    findAllClasses(db),
    findSchedulesByTerm(db, term.academicYearId, term.semester),
    findSubmissionsByTerm(db, term.academicYearId, term.semester),
  ]);

  const classIds = classes.map((c) => c._id);
  const subjectIds = Array.from(
    new Set(schedules.map((s) => s.subjectId.toHexString()))
  ).map((id) => new ObjectId(id));

  const teacherIdSet = new Set<string>();
  for (const cls of classes) {
    if (cls.homeroomTeacherId) {
      teacherIdSet.add(cls.homeroomTeacherId.toHexString());
    }
  }
  for (const sch of schedules) {
    teacherIdSet.add(sch.teacherId.toHexString());
  }
  const teacherIds = Array.from(teacherIdSet).map((id) => new ObjectId(id));

  const [enrollments, subjects, teachers] = await Promise.all([
    findEnrollmentsByClassesAndYear(db, classIds, term.academicYearId),
    findSubjectsByIds(db, subjectIds),
    findTeachersByIds(db, teacherIds),
  ]);

  const enrolledStudentIds = Array.from(
    new Set(enrollments.map((e) => e.studentId.toHexString()))
  ).map((id) => new ObjectId(id));

  const grades = await findGradesByTerm(
    db,
    term.academicYearId,
    term.semester,
    subjectIds,
    enrolledStudentIds
  );

  const subjectMap = new Map(subjects.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teachers.map((t) => [t._id.toHexString(), t]));
  const submissionMap = new Map(
    submissions.map((sub) => [
      `${sub.classId.toHexString()}:${sub.subjectId.toHexString()}`,
      sub,
    ])
  );

  // Map classId -> Set of enrolled studentId hexes
  const classStudentsMap = new Map<string, Set<string>>();
  for (const enr of enrollments) {
    const key = enr.classId.toHexString();
    let set = classStudentsMap.get(key);
    if (!set) {
      set = new Set<string>();
      classStudentsMap.set(key, set);
    }
    set.add(enr.studentId.toHexString());
  }

  // Map `${studentId}:${subjectId}` -> Set of filled GradeType ("tugas" | "uts" | "uas")
  const gradeComponentMap = new Map<string, Set<GradeType>>();
  for (const g of grades) {
    const key = `${g.studentId.toHexString()}:${g.subjectId.toHexString()}`;
    let set = gradeComponentMap.get(key);
    if (!set) {
      set = new Set<GradeType>();
      gradeComponentMap.set(key, set);
    }
    set.add(g.type);
  }

  // Deduplicate schedules per (classId, subjectId) so multiple weekly slots form 1 package
  const classPackagesMap = new Map<
    string,
    Map<string, (typeof schedules)[number]>
  >();
  for (const sch of schedules) {
    const cKey = sch.classId.toHexString();
    const sKey = sch.subjectId.toHexString();
    let pkgMap = classPackagesMap.get(cKey);
    if (!pkgMap) {
      pkgMap = new Map();
      classPackagesMap.set(cKey, pkgMap);
    }
    if (!pkgMap.has(sKey)) {
      pkgMap.set(sKey, sch);
    }
  }

  let totalPackages = 0;
  let finalizedCount = 0;

  const formattedClasses = classes.map((cls) => {
    const classIdHex = cls._id.toHexString();
    const homeroomTeacher = cls.homeroomTeacherId
      ? teacherMap.get(cls.homeroomTeacherId.toHexString())
      : undefined;
    const studentSet = classStudentsMap.get(classIdHex) ?? new Set<string>();
    const totalStudents = studentSet.size;
    const pkgMap = classPackagesMap.get(classIdHex);

    const subjectItems = Array.from(pkgMap?.values() ?? [])
      .map((sch) => {
        const subjectIdHex = sch.subjectId.toHexString();
        const subject = subjectMap.get(subjectIdHex);
        const teacher = teacherMap.get(sch.teacherId.toHexString());
        const submission = submissionMap.get(`${classIdHex}:${subjectIdHex}`);

        let filledComponents = 0;
        for (const studentIdHex of studentSet) {
          const components = gradeComponentMap.get(
            `${studentIdHex}:${subjectIdHex}`
          );
          if (components) {
            filledComponents += components.size;
          }
        }

        const totalPossible = totalStudents * 3;
        const progress =
          totalPossible > 0
            ? Math.min(100, Math.round((filledComponents / totalPossible) * 100))
            : 0;

        let status: "Belum Mulai" | "Draf" | "Terkirim" | "Tervalidasi";
        let isFinalized = false;
        if (submission?.status === "validated") {
          status = "Tervalidasi";
          isFinalized = true;
        } else if (submission?.status === "submitted") {
          status = "Terkirim";
          isFinalized = true;
        } else if (filledComponents > 0) {
          status = "Draf";
        } else {
          status = "Belum Mulai";
        }

        totalPackages += 1;
        if (isFinalized) {
          finalizedCount += 1;
        }

        const scheduleIdHex = sch._id.toHexString();
        return {
          id: scheduleIdHex,
          scheduleId: scheduleIdHex,
          classId: classIdHex,
          className: cls.name,
          subjectId: subjectIdHex,
          subjectName: subject?.name ?? "-",
          teacherId: sch.teacherId.toHexString(),
          teacherUserId: teacher?.userId ? teacher.userId.toHexString() : null,
          teacherName: teacher?.name ?? "-",
          progress,
          status,
        };
      })
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName));

    return {
      classId: classIdHex,
      className: cls.name,
      grade: cls.grade,
      major: cls.major ?? "",
      homeroomTeacherName: homeroomTeacher?.name ?? null,
      subjects: subjectItems,
    };
  });

  return {
    deadline: settings?.assessmentDeadline ?? null,
    summary: {
      totalPackages,
      finalizedCount,
      pendingCount: totalPackages - finalizedCount,
      classCount: formattedClasses.length,
    },
    classes: formattedClasses,
  };
}

export async function getMonitoringSubjectScores(
  db: Db,
  classIdHex: string,
  subjectIdHex: string,
  query: MonitoringSubjectScoresQuery
) {
  const classId = parseObjectId(classIdHex, "classId");
  const subjectId = parseObjectId(subjectIdHex, "subjectId");

  const [classDoc, subjectDoc, term] = await Promise.all([
    findClassById(db, classId),
    findSubjectById(db, subjectId),
    resolveTerm(db, query.academicYearId, query.semester),
  ]);

  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }
  if (!subjectDoc) {
    throw new AppError(
      404,
      "SUBJECT_NOT_FOUND",
      "Mata pelajaran tidak ditemukan."
    );
  }

  const enrollments = await findEnrollmentsByClassesAndYear(
    db,
    [classId],
    term.academicYearId
  );
  if (enrollments.length === 0) {
    return [];
  }

  const studentIds = enrollments.map((e) => e.studentId);
  const [students, submission, grades] = await Promise.all([
    findStudentsByIds(db, studentIds),
    findSubmissionForClassSubject(
      db,
      term.academicYearId,
      term.semester,
      classId,
      subjectId
    ),
    findGradesByTerm(
      db,
      term.academicYearId,
      term.semester,
      [subjectId],
      studentIds
    ),
  ]);

  const submissionItemMap = new Map(
    (submission?.items ?? []).map((item) => [item.studentId.toHexString(), item])
  );

  const gradesByStudent = new Map<string, typeof grades>();
  for (const g of grades) {
    const key = g.studentId.toHexString();
    let list = gradesByStudent.get(key);
    if (!list) {
      list = [];
      gradesByStudent.set(key, list);
    }
    list.push(g);
  }

  return students.map((student) => {
    const studentIdHex = student._id.toHexString();
    const submitted = submissionItemMap.get(studentIdHex);
    if (submitted) {
      return {
        studentId: studentIdHex,
        nisn: student.nisn,
        studentName: student.name,
        formativeScore: submitted.tugasScore,
        summativeScore: submitted.utsScore,
        examScore: submitted.uasScore,
        finalScore: submitted.finalScore,
        description: submitted.description ?? null,
      };
    }

    const studentGrades = gradesByStudent.get(studentIdHex) ?? [];
    const formativeScore = average(
      studentGrades.filter((g) => g.type === "tugas").map((g) => g.score)
    );
    const summativeScore = average(
      studentGrades.filter((g) => g.type === "uts").map((g) => g.score)
    );
    const examScore = average(
      studentGrades.filter((g) => g.type === "uas").map((g) => g.score)
    );

    const finalScore =
      formativeScore !== null && summativeScore !== null && examScore !== null
        ? round2(
            formativeScore * DEFAULT_WEIGHTS.tugas +
              summativeScore * DEFAULT_WEIGHTS.uts +
              examScore * DEFAULT_WEIGHTS.uas
          )
        : null;

    return {
      studentId: studentIdHex,
      nisn: student.nisn,
      studentName: student.name,
      formativeScore,
      summativeScore,
      examScore,
      finalScore,
      description: null,
    };
  });
}

export async function sendAssessmentReminders(
  db: Db,
  actorUserIdHex: string,
  input: SendMonitoringRemindersInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const term = await resolveTerm(db, input.academicYearId, input.semester);
  const now = new Date();

  const classIds = Array.from(new Set(input.classIds ?? [])).map((id) =>
    parseObjectId(id, "classIds")
  );
  const teacherIds = Array.from(new Set(input.teacherIds ?? [])).map((id) =>
    parseObjectId(id, "teacherIds")
  );

  const [classDocs, targetTeachers] = await Promise.all([
    findClassesByIds(db, classIds),
    findTeachersByIds(db, teacherIds),
  ]);

  // 1. Notifikasi untuk guru mapel (deduplikasi teacherUserIds + fallback lookup dari teacherIds)
  const teacherRecipientMap = new Map<string, ObjectId>();
  for (const userIdHex of input.teacherUserIds ?? []) {
    const oid = parseObjectId(userIdHex, "teacherUserIds");
    teacherRecipientMap.set(oid.toHexString(), oid);
  }
  for (const t of targetTeachers) {
    if (t.userId) {
      teacherRecipientMap.set(t.userId.toHexString(), t.userId);
    }
  }

  const teacherNotifications: Omit<NotificationDoc, "_id">[] = Array.from(
    teacherRecipientMap.values()
  ).map((recipientUserId) => ({
    recipientUserId,
    senderUserId: actorUserId,
    type: "report_card_notify",
    title: `Pengingat Input Nilai Semester ${
      term.semester === "ganjil" ? "Ganjil" : "Genap"
    }`,
    message: input.message,
    data: {
      classId: classDocs[0]?._id ?? new ObjectId(),
      className: classDocs.map((c) => c.name).join(", ") || "-",
      academicYearId: term.academicYearId,
      academicYear: term.academicYear,
      semester: term.semester,
    },
    isRead: false,
    createdAt: now,
  }));

  // 2. Notifikasi in-app untuk wali kelas dari classIds
  const homeroomTeacherIds = Array.from(
    new Set(
      classDocs
        .filter((c) => c.homeroomTeacherId)
        .map((c) => c.homeroomTeacherId!.toHexString())
    )
  ).map((id) => new ObjectId(id));

  const homeroomTeachers = await findTeachersByIds(db, homeroomTeacherIds);
  const homeroomTeacherMap = new Map(
    homeroomTeachers.map((t) => [t._id.toHexString(), t])
  );

  const homeroomNotifications: Omit<NotificationDoc, "_id">[] = [];
  for (const cls of classDocs) {
    if (!cls.homeroomTeacherId) continue;
    const homeroomTeacher = homeroomTeacherMap.get(
      cls.homeroomTeacherId.toHexString()
    );
    if (!homeroomTeacher?.userId) continue;

    homeroomNotifications.push({
      recipientUserId: homeroomTeacher.userId,
      senderUserId: actorUserId,
      type: "report_card_notify",
      title: `Pengingat Penilaian Kelas ${cls.name}`,
      message: input.message,
      data: {
        classId: cls._id,
        className: cls.name,
        academicYearId: term.academicYearId,
        academicYear: term.academicYear,
        semester: term.semester,
      },
      isRead: false,
      createdAt: now,
    });
  }

  const [teacherNotifiedCount, homeroomNotifiedCount] = await Promise.all([
    insertNotifications(db, teacherNotifications),
    insertNotifications(db, homeroomNotifications),
  ]);

  await createAuditLog(
    db,
    actorUserId,
    "ASSESSMENT_REMINDER_SENT",
    `monitoring:${term.academicYearId.toHexString()}:${term.semester}`
  );

  return {
    homeroomNotifiedCount,
    teacherNotifiedCount,
    createdAt: now.toISOString(),
  };
}
