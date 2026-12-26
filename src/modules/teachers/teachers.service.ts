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
  listTeachers,
  updateTeacherById,
  updateUserById,
} from "./teachers.repository";
import {
  CreateTeacherInput,
  ListTeachersQuery,
  UpdateTeacherInput,
} from "./teachers.schema";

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
