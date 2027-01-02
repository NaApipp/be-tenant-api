import { Db, ObjectId, WithId } from "mongodb";
import {
  AnnouncementDoc,
  AnnouncementStatus,
  ClassDoc,
  UserRole,
} from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  AnnouncementListFilter,
  createAnnouncement,
  createAuditLog,
  deleteAnnouncementById,
  findActiveAcademicYear,
  findAnnouncementById,
  findAnnouncementRecipientUserIds,
  findClassesByAcademicYear,
  findClassesByIds,
  findHomeroomClass,
  findStudentClassIdForAcademicYear,
  findTaughtClassIds,
  findTeacherByUserId,
  insertAnnouncementNotifications,
  listAnnouncements,
  updateAnnouncementById,
} from "./announcements.repository";
import {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  UpdateAnnouncementInput,
} from "./announcements.schema";

function formatClassSummary(doc: WithId<ClassDoc>) {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    grade: doc.grade,
    major: doc.major ?? null,
  };
}

function formatAnnouncement(
  doc: WithId<AnnouncementDoc>,
  classMap?: Map<string, WithId<ClassDoc>>
) {
  const targetClassIds = (doc.targetClassIds ?? []).map((id) => id.toHexString());
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    content: doc.content,
    targetRoles: doc.targetRoles,
    targetClassIds,
    targetClasses: targetClassIds.map((id) => {
      const cls = classMap?.get(id);
      return cls
        ? formatClassSummary(cls)
        : { id, name: null, grade: null, major: null };
    }),
    createdBy: doc.createdBy.toHexString(),
    status: doc.status ?? "published",
    readCount: doc.readCount ?? 0,
    publishedAt: doc.publishedAt,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

function dedupeObjectIds(ids: string[]): ObjectId[] {
  const seen = new Set<string>();
  const result: ObjectId[] = [];
  for (const raw of ids) {
    if (!seen.has(raw)) {
      seen.add(raw);
      result.push(new ObjectId(raw));
    }
  }
  return result;
}

async function resolveTeacherClassScope(
  db: Db,
  userId: ObjectId,
  academicYearId: ObjectId
) {
  const teacher = await findTeacherByUserId(db, userId);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const [homeroomClass, taughtClassIds] = await Promise.all([
    findHomeroomClass(db, teacher._id, academicYearId),
    findTaughtClassIds(db, teacher._id, academicYearId),
  ]);

  const taughtClasses = await findClassesByIds(db, taughtClassIds);

  const allowedMap = new Map<
    string,
    ReturnType<typeof formatClassSummary> & { isHomeroom: boolean; isTaught: boolean }
  >();

  if (homeroomClass) {
    const id = homeroomClass._id.toHexString();
    allowedMap.set(id, {
      ...formatClassSummary(homeroomClass),
      isHomeroom: true,
      isTaught: false,
    });
  }

  for (const cls of taughtClasses) {
    const id = cls._id.toHexString();
    const existing = allowedMap.get(id);
    if (existing) {
      existing.isTaught = true;
    } else {
      allowedMap.set(id, {
        ...formatClassSummary(cls),
        isHomeroom: false,
        isTaught: true,
      });
    }
  }

  return {
    homeroomClass,
    taughtClasses,
    allowedClasses: Array.from(allowedMap.values()),
    allowedClassIdSet: new Set(allowedMap.keys()),
  };
}

export async function getAnnouncementTargets(
  db: Db,
  actor: { userIdHex: string; role: UserRole }
) {
  const activeYear = await findActiveAcademicYear(db);
  if (!activeYear) {
    return {
      academicYear: null,
      homeroomClass: null,
      taughtClasses: [],
      allowedClasses: [],
    };
  }

  const academicYear = {
    id: activeYear._id.toHexString(),
    year: activeYear.year,
    activeSemester: activeYear.activeSemester,
  };

  if (actor.role === "teacher") {
    const scope = await resolveTeacherClassScope(
      db,
      new ObjectId(actor.userIdHex),
      activeYear._id
    );
    return {
      academicYear,
      homeroomClass: scope.homeroomClass ? formatClassSummary(scope.homeroomClass) : null,
      taughtClasses: scope.taughtClasses.map(formatClassSummary),
      allowedClasses: scope.allowedClasses,
    };
  }

  const allClasses = await findClassesByAcademicYear(db, activeYear._id);
  return {
    academicYear,
    homeroomClass: null,
    taughtClasses: [],
    allowedClasses: allClasses.map((cls) => ({
      ...formatClassSummary(cls),
      isHomeroom: false,
      isTaught: false,
    })),
  };
}

export async function getAllAnnouncements(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListAnnouncementsQuery
) {
  const filter: AnnouncementListFilter = {};
  if (query.search) filter.search = query.search;
  if (query.classId) filter.classId = new ObjectId(query.classId);

  if (actor.role === "admin" || actor.role === "principal") {
    if (query.targetRole) filter.targetRole = query.targetRole;
  } else if (actor.role === "teacher") {
    filter.teacherUserId = new ObjectId(actor.userIdHex);
  } else {
    filter.isStudent = true;
    const activeYear = await findActiveAcademicYear(db);
    if (activeYear) {
      filter.studentClassId = await findStudentClassIdForAcademicYear(
        db,
        new ObjectId(actor.userIdHex),
        activeYear._id
      );
    } else {
      filter.studentClassId = null;
    }
  }

  const { items, total } = await listAnnouncements(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  const classIdMap = new Map<string, ObjectId>();
  for (const doc of items) {
    for (const cid of doc.targetClassIds ?? []) {
      classIdMap.set(cid.toHexString(), cid);
    }
  }
  const classes = await findClassesByIds(db, Array.from(classIdMap.values()));
  const classMap = new Map(classes.map((c) => [c._id.toHexString(), c]));

  return {
    items: items.map((doc) => formatAnnouncement(doc, classMap)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addAnnouncement(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  input: CreateAnnouncementInput
) {
  const actorUserId = new ObjectId(actor.userIdHex);
  const now = new Date();
  const targetClassObjectIds = input.targetClassIds
    ? dedupeObjectIds(input.targetClassIds)
    : [];

  let finalTargetRoles: UserRole[];
  const classMap = new Map<string, WithId<ClassDoc>>();

  if (actor.role === "teacher") {
    if (targetClassObjectIds.length === 0) {
      throw new AppError(
        400,
        "TARGET_CLASSES_REQUIRED",
        "Guru wajib memilih minimal satu kelas penerima (targetClassIds)."
      );
    }

    if (
      input.targetRoles &&
      input.targetRoles.some((role) => role !== "student")
    ) {
      throw new AppError(
        403,
        "FORBIDDEN_TARGET_ROLE",
        "Guru hanya dapat mengirim pengumuman kepada siswa di kelas yang diwalikan atau diampu."
      );
    }

    const activeYear = await findActiveAcademicYear(db);
    if (!activeYear) {
      throw new AppError(
        400,
        "ACTIVE_ACADEMIC_YEAR_NOT_FOUND",
        "Tahun ajaran aktif tidak ditemukan."
      );
    }

    const scope = await resolveTeacherClassScope(db, actorUserId, activeYear._id);
    for (const cid of targetClassObjectIds) {
      if (!scope.allowedClassIdSet.has(cid.toHexString())) {
        throw new AppError(
          403,
          "CLASS_ACCESS_DENIED",
          "Anda tidak memiliki akses untuk mengirim pengumuman ke salah satu kelas yang dipilih."
        );
      }
    }

    const foundClasses = await findClassesByIds(db, targetClassObjectIds);
    for (const cls of foundClasses) {
      classMap.set(cls._id.toHexString(), cls);
    }
    finalTargetRoles = ["student"];
  } else {
    if (targetClassObjectIds.length > 0) {
      const foundClasses = await findClassesByIds(db, targetClassObjectIds);
      if (foundClasses.length !== targetClassObjectIds.length) {
        throw new AppError(
          404,
          "CLASS_NOT_FOUND",
          "Salah satu kelas tujuan tidak ditemukan."
        );
      }
      for (const cls of foundClasses) {
        classMap.set(cls._id.toHexString(), cls);
      }
      finalTargetRoles = input.targetRoles
        ? Array.from(new Set(input.targetRoles))
        : ["student"];
    } else {
      if (!input.targetRoles || input.targetRoles.length === 0) {
        throw new AppError(
          400,
          "TARGET_ROLES_REQUIRED",
          "Minimal satu targetRoles atau targetClassIds harus diisi."
        );
      }
      finalTargetRoles = Array.from(new Set(input.targetRoles));
    }
  }

  const created = await createAnnouncement(db, {
    title: input.title,
    content: input.content,
    targetRoles: finalTargetRoles,
    ...(targetClassObjectIds.length > 0
      ? { targetClassIds: targetClassObjectIds }
      : {}),
    createdBy: actorUserId,
    publishedAt: input.publishedAt ? new Date(input.publishedAt) : now,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "announcement.create",
    `announcement:${created._id.toHexString()}`
  );

  return formatAnnouncement(created, classMap);
}

export async function editAnnouncement(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateAnnouncementInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  const setFields: Partial<
    Pick<
      AnnouncementDoc,
      "title" | "content" | "targetRoles" | "targetClassIds" | "publishedAt"
    >
  > = {};

  if (input.title !== undefined) setFields.title = input.title;
  if (input.content !== undefined) setFields.content = input.content;
  if (input.targetRoles !== undefined) {
    setFields.targetRoles = Array.from(new Set(input.targetRoles));
  }
  if (input.targetClassIds !== undefined) {
    if (input.targetClassIds === null || input.targetClassIds.length === 0) {
      setFields.targetClassIds = [];
    } else {
      const targetClassObjectIds = dedupeObjectIds(input.targetClassIds);
      const foundClasses = await findClassesByIds(db, targetClassObjectIds);
      if (foundClasses.length !== targetClassObjectIds.length) {
        throw new AppError(
          404,
          "CLASS_NOT_FOUND",
          "Salah satu kelas tujuan tidak ditemukan."
        );
      }
      setFields.targetClassIds = targetClassObjectIds;
    }
  }
  if (input.publishedAt !== undefined) {
    setFields.publishedAt = new Date(input.publishedAt);
  }

  const updated = await updateAnnouncementById(db, id, setFields);
  if (!updated) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "announcement.update",
    `announcement:${id.toHexString()}`
  );

  const updatedClassIds = updated.targetClassIds ?? [];
  const classes = await findClassesByIds(db, updatedClassIds);
  const classMap = new Map(classes.map((c) => [c._id.toHexString(), c]));

  return formatAnnouncement(updated, classMap);
}

export async function removeAnnouncement(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  await deleteAnnouncementById(db, id);
  await createAuditLog(
    db,
    actorUserId,
    "announcement.delete",
    `announcement:${id.toHexString()}`
  );

  return { deleted: true };
}

export async function getAnnouncementDetail(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const doc = await findAnnouncementById(db, id);
  if (!doc) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  const classIds = doc.targetClassIds ?? [];
  const classes = await findClassesByIds(db, classIds);
  const classMap = new Map(classes.map((c) => [c._id.toHexString(), c]));

  return formatAnnouncement(doc, classMap);
}

export async function changeAnnouncementStatus(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  status: AnnouncementStatus
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  const updated = await updateAnnouncementById(db, id, {
    status,
    ...(status === "published" ? { publishedAt: new Date() } : {}),
  });
  if (!updated) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    `announcement.${status === "published" ? "publish" : "archive"}`,
    `announcement:${id.toHexString()}`
  );

  return {
    id: updated._id.toHexString(),
    status: updated.status ?? status,
  };
}

export async function notifyAnnouncement(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  channels: Array<"in_app" | "wa" | "email"> = ["in_app"]
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  const uniqueChannels = Array.from(new Set(channels));
  let sentCount = 0;

  if (uniqueChannels.includes("in_app")) {
    const recipients = await findAnnouncementRecipientUserIds(db, existing);
    sentCount = await insertAnnouncementNotifications(
      db,
      existing,
      actorUserId,
      recipients
    );
  }

  await createAuditLog(
    db,
    actorUserId,
    "announcement.notify",
    `announcement:${id.toHexString()}`
  );

  return {
    announcementId: existing._id.toHexString(),
    sentCount,
    failedCount: 0,
    channels: uniqueChannels,
  };
}
