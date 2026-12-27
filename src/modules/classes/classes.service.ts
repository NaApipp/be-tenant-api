import { Db, ObjectId, WithId } from "mongodb";
import { ClassDoc, StudentDoc, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  countStudentsByIds,
  createAuditLog,
  createClass,
  deleteClassById,
  findAcademicYearById,
  findActiveAcademicYear,
  findClassById,
  findExistingEnrollmentsForYear,
  findHomeroomClassConflict,
  findTaughtClassIds,
  findTeacherById,
  findTeacherByUserId,
  hasEnrollmentsInClass,
  hasTeachingScheduleInClass,
  insertEnrollments,
  listClasses,
  listClassStudents,
  updateClassById,
} from "./classes.repository";
import {
  AddClassStudentsInput,
  CreateClassInput,
  ListClassesQuery,
  ListClassStudentsQuery,
  SetHomeroomInput,
  UpdateClassInput,
} from "./classes.schema";

function formatClass(doc: WithId<ClassDoc>) {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    grade: doc.grade,
    major: doc.major ?? null,
    academicYearId: doc.academicYearId.toHexString(),
    homeroomTeacherId: doc.homeroomTeacherId ? doc.homeroomTeacherId.toHexString() : null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

function formatStudent(doc: WithId<StudentDoc>) {
  return {
    id: doc._id.toHexString(),
    userId: doc.userId.toHexString(),
    nisn: doc.nisn,
    name: doc.name,
    gender: doc.gender,
    status: doc.status,
    tanggal_lahir: doc.tanggal_lahir,
  };
}

function formatStudentForTeacher(doc: WithId<StudentDoc>) {
  return {
    id: doc._id.toHexString(),
    nisn: doc.nisn,
    name: doc.name,
    gender: doc.gender,
    status: doc.status,
  };
}

export async function getAllClasses(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListClassesQuery
) {
  let academicYearId = query.academicYearId
    ? new ObjectId(query.academicYearId)
    : undefined;
  let teacherScope: { teacherId: ObjectId; taughtClassIds: ObjectId[] } | undefined;

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, new ObjectId(actor.userIdHex));
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }

    if (!academicYearId) {
      const activeYear = await findActiveAcademicYear(db);
      if (!activeYear) {
        return {
          items: [],
          meta: { page: query.page, limit: query.limit, total: 0 },
        };
      }
      academicYearId = activeYear._id;
    }

    const taughtClassIds = await findTaughtClassIds(db, teacher._id, academicYearId);
    teacherScope = { teacherId: teacher._id, taughtClassIds };
  }

  const { items, total } = await listClasses(db, {
    page: query.page,
    limit: query.limit,
    search: query.search,
    academicYearId,
    teacherScope,
  });

  return {
    items: items.map(formatClass),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

/**
 * Memastikan 1 guru hanya menjadi wali kelas untuk maksimal 1 kelas dalam 1 tahun ajaran.
 */
async function ensureHomeroomTeacherAvailable(
  db: Db,
  homeroomTeacherId: ObjectId,
  academicYearId: ObjectId,
  excludeClassId?: ObjectId
): Promise<void> {
  const conflict = await findHomeroomClassConflict(
    db,
    homeroomTeacherId,
    academicYearId,
    excludeClassId
  );
  if (conflict) {
    throw new AppError(
      409,
      "HOMEROOM_TEACHER_CONFLICT",
      `Guru tersebut sudah menjadi wali kelas untuk kelas ${conflict.name} pada tahun ajaran ini.`
    );
  }
}

export async function addClass(
  db: Db,
  actorUserIdHex: string,
  input: CreateClassInput
) {
  const academicYearId = new ObjectId(input.academicYearId);
  const year = await findAcademicYearById(db, academicYearId);
  if (!year) {
    throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  let homeroomTeacherId: ObjectId | null = null;
  if (input.homeroomTeacherId) {
    homeroomTeacherId = new ObjectId(input.homeroomTeacherId);
    const teacher = await findTeacherById(db, homeroomTeacherId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Guru wali kelas tidak ditemukan.");
    }
    await ensureHomeroomTeacherAvailable(db, homeroomTeacherId, academicYearId);
  }

  const now = new Date();
  const created = await createClass(db, {
    name: input.name,
    grade: input.grade,
    ...(input.major ? { major: input.major } : {}),
    academicYearId,
    homeroomTeacherId,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "class.create",
    `class:${created._id.toHexString()}`
  );

  return formatClass(created);
}

export async function editClass(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateClassInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findClassById(db, id);
  if (!existing) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  const setFields: Partial<Pick<ClassDoc, "name" | "grade" | "major" | "academicYearId">> = {};
  let unsetMajor = false;

  if (input.name !== undefined) setFields.name = input.name;
  if (input.grade !== undefined) setFields.grade = input.grade;
  if (input.major !== undefined) {
    if (input.major === null) {
      unsetMajor = true;
    } else {
      setFields.major = input.major;
    }
  }
  if (input.academicYearId !== undefined) {
    const newYearId = new ObjectId(input.academicYearId);
    if (!newYearId.equals(existing.academicYearId)) {
      const year = await findAcademicYearById(db, newYearId);
      if (!year) {
        throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
      }
      const hasEnrollments = await hasEnrollmentsInClass(db, id);
      if (hasEnrollments) {
        throw new AppError(
          409,
          "CLASS_IN_USE",
          "Tahun ajaran kelas tidak dapat diubah karena sudah memiliki siswa terdaftar."
        );
      }
      if (existing.homeroomTeacherId) {
        await ensureHomeroomTeacherAvailable(db, existing.homeroomTeacherId, newYearId, id);
      }
      setFields.academicYearId = newYearId;
    }
  }

  const updated = await updateClassById(db, id, setFields, unsetMajor);
  if (!updated) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "class.update",
    `class:${id.toHexString()}`
  );

  return formatClass(updated);
}

export async function removeClass(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findClassById(db, id);
  if (!existing) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  const hasEnrollments = await hasEnrollmentsInClass(db, id);
  if (hasEnrollments) {
    throw new AppError(
      409,
      "CLASS_IN_USE",
      "Kelas masih memiliki siswa terdaftar dan tidak dapat dihapus permanen."
    );
  }

  await deleteClassById(db, id);
  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "class.delete",
    `class:${id.toHexString()}`
  );

  return { deleted: true };
}

export async function assignHomeroomTeacher(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: SetHomeroomInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findClassById(db, id);
  if (!existing) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  let homeroomTeacherId: ObjectId | null = null;
  if (input.homeroomTeacherId !== null) {
    homeroomTeacherId = new ObjectId(input.homeroomTeacherId);
    const teacher = await findTeacherById(db, homeroomTeacherId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Guru wali kelas tidak ditemukan.");
    }
    await ensureHomeroomTeacherAvailable(db, homeroomTeacherId, existing.academicYearId, id);
  }

  const updated = await updateClassById(db, id, { homeroomTeacherId });
  if (!updated) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "class.set_homeroom",
    `class:${id.toHexString()}`
  );

  return formatClass(updated);
}

export async function getClassStudents(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  idParam: string,
  query: ListClassStudentsQuery
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findClassById(db, id);
  if (!existing) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, new ObjectId(actor.userIdHex));
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }

    const isHomeroom = Boolean(existing.homeroomTeacherId?.equals(teacher._id));
    if (!isHomeroom) {
      const isTeaching = await hasTeachingScheduleInClass(
        db,
        teacher._id,
        existing._id,
        existing.academicYearId
      );
      if (!isTeaching) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda tidak memiliki akses ke daftar siswa kelas ini."
        );
      }
    }
  }

  const { items, total } = await listClassStudents(db, id, query);
  return {
    items: items.map(actor.role === "teacher" ? formatStudentForTeacher : formatStudent),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function enrollStudentsToClass(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: AddClassStudentsInput
) {
  const classId = parseObjectId(idParam, "id");
  const classDoc = await findClassById(db, classId);
  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  const uniqueStudentIds = Array.from(new Set(input.studentIds)).map((s) => new ObjectId(s));
  const foundStudentsCount = await countStudentsByIds(db, uniqueStudentIds);
  if (foundStudentsCount !== uniqueStudentIds.length) {
    throw new AppError(400, "INVALID_STUDENT_IDS", "Sebagian studentIds tidak ditemukan.");
  }

  const existingEnrollments = await findExistingEnrollmentsForYear(
    db,
    uniqueStudentIds,
    classDoc.academicYearId
  );

  if (existingEnrollments.length > 0) {
    const conflicts = existingEnrollments.map((e) => e.studentId.toHexString()).join(", ");
    throw new AppError(
      409,
      "STUDENT_ALREADY_ENROLLED",
      `Siswa sudah terdaftar di kelas lain/sama pada tahun ajaran ini: ${conflicts}`
    );
  }

  const now = new Date();
  await insertEnrollments(
    db,
    uniqueStudentIds.map((studentId) => ({
      studentId,
      classId,
      academicYearId: classDoc.academicYearId,
      createdAt: now,
    }))
  );

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "class.enroll_students",
    `class:${classId.toHexString()}`
  );

  return {
    classId: classId.toHexString(),
    academicYearId: classDoc.academicYearId.toHexString(),
    enrolledCount: uniqueStudentIds.length,
    studentIds: uniqueStudentIds.map((s) => s.toHexString()),
  };
}
