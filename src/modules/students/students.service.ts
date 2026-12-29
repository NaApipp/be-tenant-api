import { Db, ObjectId, WithId } from "mongodb";
import { StudentDoc, UserDoc } from "../../database/collections";
import { hashPassword } from "../../utils/crypto";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createAuditLog,
  createStudent,
  createUser,
  deleteStudentById,
  deleteTokensByUserId,
  deleteUserById,
  findStudentById,
  findStudentByNisn,
  findUserByIdentifier,
  hasEnrollmentsForStudent,
  listStudents,
  updateStudentById,
  updateUserById,
} from "./students.repository";
import {
  CreateStudentInput,
  ListStudentsQuery,
  UpdateStudentInput,
} from "./students.schema";

function formatStudent(doc: WithId<StudentDoc>) {
  return {
    id: doc._id.toHexString(),
    userId: doc.userId.toHexString(),
    nisn: doc.nisn,
    name: doc.name,
    gender: doc.gender,
    status: doc.status,
    tanggal_lahir: doc.tanggal_lahir,
    birthPlace: doc.birthPlace ?? null,
    religion: doc.religion ?? null,
    childOrder: doc.childOrder ?? null,
    familyStatus: doc.familyStatus ?? null,
    address: doc.address ?? null,
    phone: doc.phone ?? null,
    admission: doc.admission ?? null,
    previousEducation: doc.previousEducation ?? null,
    parents: doc.parents ?? null,
    guardian: doc.guardian ?? null,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllStudents(db: Db, query: ListStudentsQuery) {
  const { items, total } = await listStudents(db, query);
  return {
    items: items.map(formatStudent),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getStudentById(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const student = await findStudentById(db, id);
  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }
  return formatStudent(student);
}

export async function addStudent(
  db: Db,
  actorUserIdHex: string,
  input: CreateStudentInput
) {
  const existingNisn = await findStudentByNisn(db, input.nisn);
  if (existingNisn) {
    throw new AppError(409, "NISN_EXISTS", `NISN ${input.nisn} sudah terdaftar.`);
  }

  const existingUser = await findUserByIdentifier(db, input.nisn);
  if (existingUser) {
    throw new AppError(409, "ACCOUNT_EXISTS", `Identifier ${input.nisn} sudah digunakan akun lain.`);
  }

  const now = new Date();
  const passwordHash = await hashPassword(input.tanggal_lahir);

  const createdUser = await createUser(db, {
    identifier: input.nisn,
    passwordHash,
    role: "student",
    status: input.status,
    mustSetPassword: false,
    createdAt: now,
    updatedAt: now,
  });

  try {
    const createdStudent = await createStudent(db, {
      userId: createdUser._id,
      nisn: input.nisn,
      name: input.name,
      gender: input.gender,
      status: input.status,
      tanggal_lahir: input.tanggal_lahir,
      birthPlace: input.birthPlace,
      religion: input.religion,
      childOrder: input.childOrder,
      familyStatus: input.familyStatus,
      address: input.address,
      phone: input.phone,
      admission: input.admission,
      previousEducation: input.previousEducation,
      parents: input.parents,
      guardian: input.guardian,
      createdAt: now,
      updatedAt: now,
    });

    await createAuditLog(
      db,
      new ObjectId(actorUserIdHex),
      "student.create",
      `student:${createdStudent._id.toHexString()}`
    );

    return formatStudent(createdStudent);
  } catch (err) {
    await deleteUserById(db, createdUser._id);
    throw err;
  }
}

export async function editStudent(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateStudentInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findStudentById(db, id);
  if (!existing) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  if (input.nisn && input.nisn !== existing.nisn) {
    const duplicateNisn = await findStudentByNisn(db, input.nisn);
    if (duplicateNisn) {
      throw new AppError(409, "NISN_EXISTS", `NISN ${input.nisn} sudah terdaftar.`);
    }
    const duplicateUser = await findUserByIdentifier(db, input.nisn);
    if (duplicateUser && !duplicateUser._id.equals(existing.userId)) {
      throw new AppError(
        409,
        "ACCOUNT_EXISTS",
        `Identifier ${input.nisn} sudah digunakan akun lain.`
      );
    }
  }

  const userUpdates: Partial<Pick<UserDoc, "identifier" | "passwordHash" | "status">> = {};
  if (input.nisn !== undefined && input.nisn !== existing.nisn) {
    userUpdates.identifier = input.nisn;
  }
  if (input.status !== undefined && input.status !== existing.status) {
    userUpdates.status = input.status;
  }
  if (input.tanggal_lahir !== undefined && input.tanggal_lahir !== existing.tanggal_lahir) {
    userUpdates.passwordHash = await hashPassword(input.tanggal_lahir);
  }

  if (Object.keys(userUpdates).length > 0) {
    await updateUserById(db, existing.userId, userUpdates);
    if (input.status === "inactive") {
      await deleteTokensByUserId(db, existing.userId);
    }
  }

  const updated = await updateStudentById(db, id, input);
  if (!updated) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "student.update",
    `student:${id.toHexString()}`
  );

  return formatStudent(updated);
}

export async function removeStudent(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findStudentById(db, id);
  if (!existing) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  const hasEnrollments = await hasEnrollmentsForStudent(db, id);
  if (hasEnrollments) {
    throw new AppError(
      409,
      "STUDENT_IN_USE",
      "Siswa masih terdaftar di riwayat kelas (enrollments). Nonaktifkan status melalui PATCH /students/:id."
    );
  }

  await deleteStudentById(db, id);
  await deleteUserById(db, existing.userId);

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "student.delete",
    `student:${id.toHexString()}`
  );

  return { deleted: true };
}
