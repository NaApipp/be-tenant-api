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
  createStudentSchema,
} from "./students.schema";
import { buildExcelTemplate, parseExcelBuffer } from "../../utils/excel";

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
    pasFoto: doc.pasFoto ?? null,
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

function normalizeGender(raw: unknown): string {
  const v = String(raw ?? "").trim().toUpperCase();
  if (v === "L" || v === "LAKI-LAKI" || v === "LAKI" || v === "M") return "L";
  if (v === "P" || v === "PEREMPUAN" || v === "WANITA" || v === "F") return "P";
  return v;
}

function mapExcelRowToStudentPayload(row: Record<string, string>): Record<string, unknown> {
  const pick = (...keys: string[]): string | undefined => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== "") return row[k];
    }
    return undefined;
  };

  const payload: Record<string, unknown> = {
    nisn: pick("nisn"),
    name: pick("name", "nama", "nama_lengkap", "nama_peserta_didik"),
    gender: normalizeGender(pick("gender", "jenis_kelamin", "jk")),
    status: (pick("status") ?? "active").toLowerCase(),
    tanggal_lahir: normalizeDobToDdmmyy(
      pick("tanggal_lahir", "tgl_lahir", "dob")
    ),
  };

  const birthPlace = pick("birthplace", "birth_place", "tempat_lahir");
  if (birthPlace) payload.birthPlace = birthPlace;

  const religion = pick("religion", "agama");
  if (religion) payload.religion = religion;

  const childOrder = pick("childorder", "child_order", "anak_ke");
  if (childOrder) payload.childOrder = Number(childOrder);

  const familyStatus = pick("familystatus", "family_status", "status_dalam_keluarga");
  if (familyStatus) payload.familyStatus = familyStatus;

  const address = pick("address", "alamat", "alamat_peserta_didik");
  if (address) payload.address = address;

  const phone = pick("phone", "no_telp", "nomor_telepon", "telepon");
  if (phone) payload.phone = phone;

  const admClass = pick("admission_classname", "admission_class", "diterima_di_kelas");
  const admDate = pick("admission_accepteddate", "admission_date", "diterima_pada_tanggal");
  const admSem = pick("admission_semester", "diterima_semester")?.toLowerCase();
  if (admClass || admDate || admSem) {
    payload.admission = {
      ...(admClass ? { className: admClass } : {}),
      ...(admDate ? { acceptedDate: admDate } : {}),
      ...(admSem ? { semester: admSem } : {}),
    };
  }

  const prevSchool = pick("prev_schoolname", "sekolah_asal_nama", "sekolah_asal");
  const prevAddr = pick("prev_schooladdress", "sekolah_asal_alamat");
  const certYear = pick("prev_certificateyear", "ijazah_tahun");
  const certNum = pick("prev_certificatenumber", "ijazah_nomor");
  const skhunYear = pick("prev_skhunyear", "skhun_tahun");
  const skhunNum = pick("prev_skhunnumber", "skhun_nomor");
  if (prevSchool || prevAddr || certYear || certNum || skhunYear || skhunNum) {
    payload.previousEducation = {
      ...(prevSchool ? { schoolName: prevSchool } : {}),
      ...(prevAddr ? { schoolAddress: prevAddr } : {}),
      ...(certYear ? { certificateYear: certYear } : {}),
      ...(certNum ? { certificateNumber: certNum } : {}),
      ...(skhunYear ? { skhunYear } : {}),
      ...(skhunNum ? { skhunNumber: skhunNum } : {}),
    };
  }

  const fatherName = pick("fathername", "father_name", "nama_ayah");
  const motherName = pick("mothername", "mother_name", "nama_ibu");
  const parentsAddr = pick("parents_address", "alamat_orang_tua");
  const parentsPhone = pick("parents_phone", "telepon_orang_tua");
  const fatherOcc = pick("fatheroccupation", "father_occupation", "pekerjaan_ayah");
  const motherOcc = pick("motheroccupation", "mother_occupation", "pekerjaan_ibu");
  if (fatherName || motherName || parentsAddr || parentsPhone || fatherOcc || motherOcc) {
    payload.parents = {
      ...(fatherName ? { fatherName } : {}),
      ...(motherName ? { motherName } : {}),
      ...(parentsAddr ? { address: parentsAddr } : {}),
      ...(parentsPhone ? { phone: parentsPhone } : {}),
      ...(fatherOcc ? { fatherOccupation: fatherOcc } : {}),
      ...(motherOcc ? { motherOccupation: motherOcc } : {}),
    };
  }

  const guardianName = pick("guardian_name", "nama_wali");
  const guardianAddr = pick("guardian_address", "alamat_wali");
  const guardianPhone = pick("guardian_phone", "telepon_wali", "no_telp_wali");
  const guardianOcc = pick("guardian_occupation", "pekerjaan_wali");
  if (guardianName || guardianAddr || guardianPhone || guardianOcc) {
    payload.guardian = {
      ...(guardianName ? { name: guardianName } : {}),
      ...(guardianAddr ? { address: guardianAddr } : {}),
      ...(guardianPhone ? { phone: guardianPhone } : {}),
      ...(guardianOcc ? { occupation: guardianOcc } : {}),
    };
  }

  return payload;
}

async function processStudentBatch(
  db: Db,
  actorUserIdHex: string,
  entries: Array<{ rowNumber: number; raw: Record<string, unknown> }>
) {
  const inserted: ReturnType<typeof formatStudent>[] = [];
  const errors: Array<{ row: number; identifier: string | null; message: string }> = [];

  for (const entry of entries) {
    const rawIdentifier =
      typeof entry.raw.nisn === "string" && entry.raw.nisn.trim()
        ? entry.raw.nisn.trim()
        : null;

    const normalizedRaw = {
      ...entry.raw,
      ...(entry.raw.tanggal_lahir !== undefined
        ? { tanggal_lahir: normalizeDobToDdmmyy(entry.raw.tanggal_lahir) }
        : {}),
      ...(entry.raw.gender !== undefined
        ? { gender: normalizeGender(entry.raw.gender) }
        : {}),
    };

    const parsed = createStudentSchema.shape.body.safeParse(normalizedRaw);
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      errors.push({
        row: entry.rowNumber,
        identifier: rawIdentifier,
        message: msg || "Validasi data siswa gagal.",
      });
      continue;
    }

    try {
      const created = await addStudent(db, actorUserIdHex, parsed.data);
      inserted.push(created);
    } catch (err) {
      const message =
        err instanceof AppError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Gagal menyimpan data siswa.";
      errors.push({
        row: entry.rowNumber,
        identifier: parsed.data.nisn,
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

export async function updateStudentPhoto(
  db: Db,
  actorUserIdHex: string,
  actorRole: string,
  idParam: string,
  file: Express.Multer.File
) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", "File pas foto siswa wajib diunggah.");
  }

  const id = parseObjectId(idParam, "id");
  const existing = await findStudentById(db, id);
  if (!existing) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  if (
    actorRole === "student" &&
    (!existing.userId || existing.userId.toHexString() !== actorUserIdHex)
  ) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Siswa hanya dapat mengunggah pas foto miliknya sendiri."
    );
  }

  const mime =
    file.mimetype && file.mimetype.startsWith("image/")
      ? file.mimetype
      : "image/png";
  const pasFoto = `data:${mime};base64,${file.buffer.toString("base64")}`;

  const updated = await updateStudentById(db, id, { pasFoto });
  if (!updated) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data siswa tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "UPDATE_STUDENT_PHOTO",
    `student:${id.toHexString()}`
  );

  return formatStudent(updated);
}

export async function bulkImportStudentsFromJson(
  db: Db,
  actorUserIdHex: string,
  rawStudents: Record<string, unknown>[]
) {
  const entries = rawStudents.map((raw, idx) => ({
    rowNumber: idx + 1,
    raw,
  }));
  return processStudentBatch(db, actorUserIdHex, entries);
}

export async function importStudentsFromExcel(
  db: Db,
  actorUserIdHex: string,
  fileBuffer: Buffer
) {
  const parsedRows = parseExcelBuffer(fileBuffer);
  if (parsedRows.length > 500) {
    throw new AppError(
      400,
      "TOO_MANY_ROWS",
      "Maksimal 500 baris siswa per file upload."
    );
  }

  const entries = parsedRows.map((r) => ({
    rowNumber: r.rowNumber,
    raw: mapExcelRowToStudentPayload(r.data),
  }));
  return processStudentBatch(db, actorUserIdHex, entries);
}

export function generateStudentsExcelTemplate(): Buffer {
  const headers = [
    "nisn",
    "name",
    "gender",
    "tanggal_lahir",
    "status",
    "birthPlace",
    "religion",
    "childOrder",
    "familyStatus",
    "address",
    "phone",
    "admission_className",
    "admission_acceptedDate",
    "admission_semester",
    "prev_schoolName",
    "prev_schoolAddress",
    "prev_certificateYear",
    "prev_certificateNumber",
    "prev_skhunYear",
    "prev_skhunNumber",
    "fatherName",
    "motherName",
    "parents_address",
    "parents_phone",
    "fatherOccupation",
    "motherOccupation",
    "guardian_name",
    "guardian_address",
    "guardian_phone",
    "guardian_occupation",
  ];
  const sampleRows = [
    [
      "9900112201",
      "Budi Santoso",
      "L",
      "150808",
      "active",
      "Jakarta",
      "Islam",
      1,
      "Anak Kandung",
      "Jl. Merdeka No. 10",
      "081234567890",
      "X IPA 1",
      "2026-07-15",
      "ganjil",
      "SMPN 1 Jakarta",
      "Jl. Pendidikan No. 1",
      "2026",
      "DN-01/SMP/00123",
      "2026",
      "SKHUN-00123",
      "Ahmad Santoso",
      "Siti Aminah",
      "Jl. Merdeka No. 10",
      "081298765432",
      "Wiraswasta",
      "Ibu Rumah Tangga",
      "",
      "",
      "",
      "",
    ],
  ];
  return buildExcelTemplate("Template_Siswa", headers, sampleRows);
}
