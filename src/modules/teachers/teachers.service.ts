import { Db, ObjectId, WithId } from "mongodb";
import { TeacherDoc, UserDoc } from "../../database/collections";
import { hashPassword } from "../../utils/crypto";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  countSubjectsByIds,
  createAuditLog,
  createTeacher,
  createUser,
  deleteTeacherById,
  deleteUserById,
  findTeacherById,
  findTeacherByNip,
  findUserById,
  findUserByIdentifierOrEmail,
  findUsersByIds,
  isTeacherHomeroom,
  listAllSubjects,
  listTeachers,
  updateTeacherById,
  updateUserById,
} from "./teachers.repository";
import {
  CreateTeacherInput,
  ListTeachersQuery,
  UpdateTeacherInput,
  createTeacherSchema,
} from "./teachers.schema";
import { buildExcelTemplate, parseExcelBuffer } from "../../utils/excel";

function formatTeacher(teacher: WithId<TeacherDoc>, user?: WithId<UserDoc> | null) {
  return {
    id: teacher._id.toHexString(),
    userId: teacher.userId.toHexString(),
    nip: teacher.nip ?? null,
    email: user?.email ?? null,
    identifier: user?.identifier ?? null,
    status: user?.status ?? null,
    name: teacher.name,
    subjectIds: teacher.subjectIds.map((id) => id.toHexString()),
    tanggal_lahir: teacher.tanggal_lahir,
    createdAt: teacher.createdAt ?? null,
    updatedAt: teacher.updatedAt ?? null,
  };
}

async function validateSubjectIds(db: Db, rawIds: string[]): Promise<ObjectId[]> {
  const uniqueIds = Array.from(new Set(rawIds)).map((id) => new ObjectId(id));
  if (uniqueIds.length === 0) return [];

  const foundCount = await countSubjectsByIds(db, uniqueIds);
  if (foundCount !== uniqueIds.length) {
    throw new AppError(400, "INVALID_SUBJECT_IDS", "Sebagian subjectIds tidak ditemukan.");
  }
  return uniqueIds;
}

export async function getAllTeachers(db: Db, query: ListTeachersQuery) {
  const { items, total } = await listTeachers(db, query);
  const users = await findUsersByIds(
    db,
    items.map((t) => t.userId)
  );
  const userMap = new Map(users.map((u) => [u._id.toHexString(), u]));

  return {
    items: items.map((t) => formatTeacher(t, userMap.get(t.userId.toHexString()))),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getTeacherById(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const teacher = await findTeacherById(db, id);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Data guru tidak ditemukan.");
  }
  const user = await findUserById(db, teacher.userId);
  return formatTeacher(teacher, user);
}

export async function addTeacher(
  db: Db,
  actorUserIdHex: string,
  input: CreateTeacherInput
) {
  const subjectIds = await validateSubjectIds(db, input.subjectIds);
  const identifier = input.nip ?? input.email!;

  if (input.nip) {
    const existingNip = await findTeacherByNip(db, input.nip);
    if (existingNip) {
      throw new AppError(409, "NIP_EXISTS", `NIP ${input.nip} sudah terdaftar.`);
    }
  }

  const existingUser = await findUserByIdentifierOrEmail(db, identifier, input.email);
  if (existingUser) {
    throw new AppError(409, "ACCOUNT_EXISTS", "NIP atau email sudah digunakan akun lain.");
  }

  const now = new Date();
  const passwordHash = await hashPassword(input.tanggal_lahir);

  const userDoc: Omit<UserDoc, "_id"> = {
    identifier,
    ...(input.email ? { email: input.email } : {}),
    passwordHash,
    role: "teacher",
    status: "active",
    mustSetPassword: false,
    createdAt: now,
    updatedAt: now,
  };

  const createdUser = await createUser(db, userDoc);

  try {
    const teacherDoc: Omit<TeacherDoc, "_id"> = {
      userId: createdUser._id,
      ...(input.nip ? { nip: input.nip } : {}),
      name: input.name,
      subjectIds,
      tanggal_lahir: input.tanggal_lahir,
      createdAt: now,
      updatedAt: now,
    };

    const createdTeacher = await createTeacher(db, teacherDoc);

    await createAuditLog(
      db,
      new ObjectId(actorUserIdHex),
      "teacher.create",
      `teacher:${createdTeacher._id.toHexString()}`
    );

    return formatTeacher(createdTeacher, createdUser);
  } catch (err) {
    // Rollback akun user jika insert teacher gagal
    await deleteUserById(db, createdUser._id);
    throw err;
  }
}

export async function editTeacher(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateTeacherInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findTeacherById(db, id);
  if (!existing) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Data guru tidak ditemukan.");
  }

  const user = await findUserById(db, existing.userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Akun user untuk guru ini tidak ditemukan.");
  }

  const nextNip = input.nip === undefined ? existing.nip : (input.nip ?? undefined);
  const nextEmail = input.email === undefined ? user.email : (input.email ?? undefined);

  if (!nextNip && !nextEmail) {
    throw new AppError(
      400,
      "MISSING_IDENTIFIER",
      "Guru wajib memiliki minimal NIP atau email untuk login."
    );
  }

  if (input.nip && input.nip !== existing.nip) {
    const duplicateNip = await findTeacherByNip(db, input.nip);
    if (duplicateNip) {
      throw new AppError(409, "NIP_EXISTS", `NIP ${input.nip} sudah terdaftar.`);
    }
  }

  const teacherSet: Partial<Pick<TeacherDoc, "nip" | "name" | "subjectIds" | "tanggal_lahir">> =
    {};
  let unsetNip = false;

  if (input.nip !== undefined) {
    if (input.nip === null) {
      unsetNip = true;
    } else {
      teacherSet.nip = input.nip;
    }
  }
  if (input.name !== undefined) teacherSet.name = input.name;
  if (input.tanggal_lahir !== undefined) teacherSet.tanggal_lahir = input.tanggal_lahir;
  if (input.subjectIds !== undefined) {
    teacherSet.subjectIds = await validateSubjectIds(db, input.subjectIds);
  }

  const userSet: Partial<Pick<UserDoc, "identifier" | "email" | "passwordHash">> = {};
  let unsetEmail = false;
  const nextIdentifier = nextNip ?? nextEmail!;

  if (nextIdentifier !== user.identifier) {
    userSet.identifier = nextIdentifier;
  }
  if (input.email !== undefined) {
    if (input.email === null) {
      unsetEmail = true;
    } else {
      userSet.email = input.email;
    }
  }
  if (input.tanggal_lahir !== undefined) {
    userSet.passwordHash = await hashPassword(input.tanggal_lahir);
  }

  if (Object.keys(userSet).length > 0 || unsetEmail) {
    await updateUserById(db, user._id, userSet, unsetEmail);
  }

  const updatedTeacher = await updateTeacherById(db, id, teacherSet, unsetNip);
  const updatedUser = await findUserById(db, existing.userId);

  if (!updatedTeacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Data guru tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "teacher.update",
    `teacher:${id.toHexString()}`
  );

  return formatTeacher(updatedTeacher, updatedUser);
}

export async function removeTeacher(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findTeacherById(db, id);
  if (!existing) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Data guru tidak ditemukan.");
  }

  const isHomeroom = await isTeacherHomeroom(db, id);
  if (isHomeroom) {
    throw new AppError(
      409,
      "TEACHER_IN_USE",
      "Guru masih menjadi wali kelas dan tidak dapat dihapus permanen."
    );
  }

  await deleteTeacherById(db, id);
  await deleteUserById(db, existing.userId);

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "teacher.delete",
    `teacher:${id.toHexString()}`
  );

  return { deleted: true };
}

function normalizeDobToDdmmyy(raw: unknown): string {
  const str = String(raw ?? "").trim();
  if (/^\d{6}$/.test(str)) return str;
  if (/^\d{5}$/.test(str)) return str.padStart(6, "0");

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}${isoMatch[2]}${isoMatch[1].slice(-2)}`;
  }

  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slashMatch) {
    const dd = slashMatch[1].padStart(2, "0");
    const mm = slashMatch[2].padStart(2, "0");
    const yy = slashMatch[3].slice(-2);
    return `${dd}${mm}${yy}`;
  }

  return str;
}

function mapExcelRowToTeacherPayload(row: Record<string, string>): Record<string, unknown> {
  const pick = (...keys: string[]): string | undefined => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== "") return row[k];
    }
    return undefined;
  };

  const nip = pick("nip");
  const email = pick("email");
  const name = pick("name", "nama", "nama_guru", "nama_lengkap");
  const tanggal_lahir = normalizeDobToDdmmyy(
    pick("tanggal_lahir", "tgl_lahir", "dob")
  );
  const subjectsRaw = pick("subjects", "subject_codes", "mata_pelajaran", "mapel");
  const subjectIdsRaw = pick("subjectids", "subject_ids");

  const payload: Record<string, unknown> = {
    ...(nip ? { nip } : {}),
    ...(email ? { email } : {}),
    name,
    tanggal_lahir,
  };

  if (subjectIdsRaw) {
    payload.subjectIds = subjectIdsRaw
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (subjectsRaw) {
    payload.subjects = subjectsRaw
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return payload;
}

async function processTeacherBatch(
  db: Db,
  actorUserIdHex: string,
  entries: Array<{ rowNumber: number; raw: Record<string, unknown> }>
) {
  const allSubjects = await listAllSubjects(db);
  const subjectIdByCodeOrName = new Map<string, string>();
  for (const sub of allSubjects) {
    subjectIdByCodeOrName.set(sub.code.trim().toLowerCase(), sub._id.toHexString());
    subjectIdByCodeOrName.set(sub.name.trim().toLowerCase(), sub._id.toHexString());
  }

  const inserted: ReturnType<typeof formatTeacher>[] = [];
  const errors: Array<{ row: number; identifier: string | null; message: string }> = [];

  for (const entry of entries) {
    const rawNip =
      typeof entry.raw.nip === "string" && entry.raw.nip.trim()
        ? entry.raw.nip.trim()
        : null;
    const rawEmail =
      typeof entry.raw.email === "string" && entry.raw.email.trim()
        ? entry.raw.email.trim()
        : null;
    const rawIdentifier = rawNip ?? rawEmail;

    const copy: Record<string, unknown> = { ...entry.raw };
    if (copy.tanggal_lahir !== undefined) {
      copy.tanggal_lahir = normalizeDobToDdmmyy(copy.tanggal_lahir);
    }

    // Resolve subjects (kode atau nama mapel) ke subjectIds jika dikirim
    const unknownSubjects: string[] = [];
    const resolvedIds: string[] = Array.isArray(copy.subjectIds)
      ? copy.subjectIds.map((v) => String(v).trim()).filter(Boolean)
      : [];

    if (Array.isArray(copy.subjects)) {
      for (const item of copy.subjects) {
        const token = String(item).trim();
        if (!token) continue;
        const foundId = subjectIdByCodeOrName.get(token.toLowerCase());
        if (foundId) {
          resolvedIds.push(foundId);
        } else {
          unknownSubjects.push(token);
        }
      }
      delete copy.subjects;
    }

    if (unknownSubjects.length > 0) {
      errors.push({
        row: entry.rowNumber,
        identifier: rawIdentifier,
        message: `Mata pelajaran tidak ditemukan: ${unknownSubjects.join(", ")}.`,
      });
      continue;
    }

    copy.subjectIds = Array.from(new Set(resolvedIds));

    const parsed = createTeacherSchema.shape.body.safeParse(copy);
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      errors.push({
        row: entry.rowNumber,
        identifier: rawIdentifier,
        message: msg || "Validasi data guru gagal.",
      });
      continue;
    }

    try {
      const created = await addTeacher(db, actorUserIdHex, parsed.data);
      inserted.push(created);
    } catch (err) {
      const message =
        err instanceof AppError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Gagal menyimpan data guru.";
      errors.push({
        row: entry.rowNumber,
        identifier: parsed.data.nip ?? parsed.data.email ?? rawIdentifier,
        message,
      });
    }
  }

  return {
    totalRows: entries.length,
    successCount: inserted.length,
    failedCount: errors.length,
    inserted,
    errors,
  };
}

export async function bulkImportTeachersFromJson(
  db: Db,
  actorUserIdHex: string,
  rawTeachers: Record<string, unknown>[]
) {
  const entries = rawTeachers.map((raw, idx) => ({
    rowNumber: idx + 1,
    raw,
  }));
  return processTeacherBatch(db, actorUserIdHex, entries);
}

export async function importTeachersFromExcel(
  db: Db,
  actorUserIdHex: string,
  fileBuffer: Buffer
) {
  const parsedRows = parseExcelBuffer(fileBuffer);
  if (parsedRows.length > 500) {
    throw new AppError(
      400,
      "TOO_MANY_ROWS",
      "Maksimal 500 baris guru per file upload."
    );
  }

  const entries = parsedRows.map((r) => ({
    rowNumber: r.rowNumber,
    raw: mapExcelRowToTeacherPayload(r.data),
  }));
  return processTeacherBatch(db, actorUserIdHex, entries);
}

export function generateTeachersExcelTemplate(): Buffer {
  const headers = ["nip", "email", "name", "tanggal_lahir", "subjects"];
  const sampleRows = [
    [
      "199001012020011001",
      "budi.guru@sekolah.sch.id",
      "Budi Wijaya, S.Pd.",
      "010190",
      "MTK01, FIS01",
    ],
  ];
  return buildExcelTemplate("Template_Guru", headers, sampleRows);
}
