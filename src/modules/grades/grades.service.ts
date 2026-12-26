import { Db, ObjectId, WithId } from "mongodb";
import { GradeDoc, Semester, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  GradeListFilter,
  createAuditLog,
  createGrade,
  deleteGradeById,
  findEnrollmentByStudentAndYear,
  findEnrollmentsByClassesAndYears,
  findGradeById,
  findSchedulesByTeacher,
  findStudentByUserId,
  findTeacherByUserId,
  findTeachingSchedule,
  listGrades,
  updateGradeById,
} from "./grades.repository";
import { CreateGradeInput, ListGradesQuery, UpdateGradeInput } from "./grades.schema";

function formatGrade(doc: WithId<GradeDoc>) {
  return {
    id: doc._id.toHexString(),
    studentId: doc.studentId.toHexString(),
    subjectId: doc.subjectId.toHexString(),
    academicYearId: doc.academicYearId.toHexString(),
    semester: doc.semester,
    type: doc.type,
    score: doc.score,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

async function assertTeacherCanGrade(
  db: Db,
  actorUserId: ObjectId,
  params: {
    studentId: ObjectId;
    subjectId: ObjectId;
    academicYearId: ObjectId;
    semester: Semester;
  }
): Promise<void> {
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const enrollment = await findEnrollmentByStudentAndYear(
    db,
    params.studentId,
    params.academicYearId
  );
  if (!enrollment) {
    throw new AppError(
      404,
      "STUDENT_NOT_ENROLLED",
      "Siswa tidak terdaftar di kelas mana pun pada tahun ajaran ini."
    );
  }

  const teachingSchedule = await findTeachingSchedule(db, {
    teacherId: teacher._id,
    classId: enrollment.classId,
    subjectId: params.subjectId,
    academicYearId: params.academicYearId,
    semester: params.semester,
  });

  if (!teachingSchedule) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda hanya dapat mengelola nilai untuk mapel dan kelas yang Anda ajar sesuai jadwal."
    );
  }
}

export async function getAllGrades(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListGradesQuery
) {
  const filter: GradeListFilter = {};
  if (query.subjectId) filter.subjectId = new ObjectId(query.subjectId);
  if (query.academicYearId) filter.academicYearId = new ObjectId(query.academicYearId);
  if (query.semester) filter.semester = query.semester;
  if (query.type) filter.type = query.type;

  const actorUserId = new ObjectId(actor.userIdHex);

  if (actor.role === "student") {
    const student = await findStudentByUserId(db, actorUserId);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "Profil siswa untuk akun ini tidak ditemukan.");
    }
    if (query.studentId && query.studentId !== student._id.toHexString()) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Anda hanya dapat melihat nilai milik Anda sendiri."
      );
    }
    filter.studentId = student._id;
  } else if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, actorUserId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    const schedules = await findSchedulesByTeacher(db, teacher._id, {
      subjectId: filter.subjectId,
      academicYearId: filter.academicYearId,
      semester: filter.semester,
    });

    if (schedules.length === 0) {
      return {
        items: [],
        meta: { page: query.page, limit: query.limit, total: 0 },
      };
    }

    const pairMap = new Map<string, { classId: ObjectId; academicYearId: ObjectId }>();
    for (const s of schedules) {
      const key = `${s.classId.toHexString()}:${s.academicYearId.toHexString()}`;
      if (!pairMap.has(key)) {
        pairMap.set(key, { classId: s.classId, academicYearId: s.academicYearId });
      }
    }

    const enrollments = await findEnrollmentsByClassesAndYears(
      db,
      Array.from(pairMap.values())
    );

    const studentsByClassYear = new Map<string, ObjectId[]>();
    for (const e of enrollments) {
      const key = `${e.classId.toHexString()}:${e.academicYearId.toHexString()}`;
      const list = studentsByClassYear.get(key) ?? [];
      list.push(e.studentId);
      studentsByClassYear.set(key, list);
    }

    const scopeSet = new Set<string>();
    const allowedScopes: NonNullable<GradeListFilter["allowedScopes"]> = [];
    for (const s of schedules) {
      const key = `${s.classId.toHexString()}:${s.academicYearId.toHexString()}`;
      const studentIds = studentsByClassYear.get(key) ?? [];
      for (const sid of studentIds) {
        if (query.studentId && sid.toHexString() !== query.studentId) continue;
        const scopeKey = `${sid.toHexString()}:${s.subjectId.toHexString()}:${s.academicYearId.toHexString()}:${s.semester}`;
        if (!scopeSet.has(scopeKey)) {
          scopeSet.add(scopeKey);
          allowedScopes.push({
            studentId: sid,
            subjectId: s.subjectId,
            academicYearId: s.academicYearId,
            semester: s.semester,
          });
        }
      }
    }

    filter.allowedScopes = allowedScopes;
  } else {
    // admin / principal
    if (query.studentId) filter.studentId = new ObjectId(query.studentId);
  }

  const { items, total } = await listGrades(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: items.map(formatGrade),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addGrade(
  db: Db,
  actorUserIdHex: string,
  input: CreateGradeInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const studentId = new ObjectId(input.studentId);
  const subjectId = new ObjectId(input.subjectId);
  const academicYearId = new ObjectId(input.academicYearId);

  await assertTeacherCanGrade(db, actorUserId, {
    studentId,
    subjectId,
    academicYearId,
    semester: input.semester,
  });

  const now = new Date();
  const created = await createGrade(db, {
    studentId,
    subjectId,
    academicYearId,
    semester: input.semester,
    type: input.type,
    score: input.score,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "grade.create",
    `grade:${created._id.toHexString()}`
  );

  return formatGrade(created);
}

export async function editGrade(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateGradeInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findGradeById(db, id);
  if (!existing) {
    throw new AppError(404, "GRADE_NOT_FOUND", "Data nilai tidak ditemukan.");
  }

  await assertTeacherCanGrade(db, actorUserId, {
    studentId: existing.studentId,
    subjectId: existing.subjectId,
    academicYearId: existing.academicYearId,
    semester: existing.semester,
  });

  const setFields: Partial<Pick<GradeDoc, "type" | "score">> = {};
  if (input.type !== undefined) setFields.type = input.type;
  if (input.score !== undefined) setFields.score = input.score;

  const updated = await updateGradeById(db, id, setFields);
  if (!updated) {
    throw new AppError(404, "GRADE_NOT_FOUND", "Data nilai tidak ditemukan.");
  }

  await createAuditLog(db, actorUserId, "grade.update", `grade:${id.toHexString()}`);

  return formatGrade(updated);
}

export async function removeGrade(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findGradeById(db, id);
  if (!existing) {
    throw new AppError(404, "GRADE_NOT_FOUND", "Data nilai tidak ditemukan.");
  }

  await assertTeacherCanGrade(db, actorUserId, {
    studentId: existing.studentId,
    subjectId: existing.subjectId,
    academicYearId: existing.academicYearId,
    semester: existing.semester,
  });

  await deleteGradeById(db, id);
  await createAuditLog(db, actorUserId, "grade.delete", `grade:${id.toHexString()}`);

  return { deleted: true };
}
