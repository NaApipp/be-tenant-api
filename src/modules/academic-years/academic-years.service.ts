import { Db, ObjectId, WithId } from "mongodb";
import { AcademicYearDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createAcademicYear,
  createAuditLog,
  deactivateOtherAcademicYears,
  deleteAcademicYearById,
  findAcademicYearById,
  findAcademicYearByYear,
  isAcademicYearUsed,
  listAcademicYears,
  updateAcademicYearById,
} from "./academic-years.repository";
import {
  CreateAcademicYearInput,
  ListAcademicYearsQuery,
  UpdateAcademicYearInput,
} from "./academic-years.schema";

function formatAcademicYear(doc: WithId<AcademicYearDoc>) {
  return {
    id: doc._id.toHexString(),
    year: doc.year,
    activeSemester: doc.activeSemester,
    isActive: doc.isActive,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllAcademicYears(db: Db, query: ListAcademicYearsQuery) {
  const { items, total } = await listAcademicYears(db, query);
  return {
    items: items.map(formatAcademicYear),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addAcademicYear(
  db: Db,
  actorUserIdHex: string,
  input: CreateAcademicYearInput
) {
  const existing = await findAcademicYearByYear(db, input.year);
  if (existing) {
    throw new AppError(409, "ACADEMIC_YEAR_EXISTS", `Tahun ajaran ${input.year} sudah terdaftar.`);
  }

  if (input.isActive) {
    await deactivateOtherAcademicYears(db);
  }

  const now = new Date();
  const created = await createAcademicYear(db, {
    year: input.year,
    activeSemester: input.activeSemester,
    isActive: input.isActive,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "academic_year.create",
    `academic_year:${created._id.toHexString()}`
  );

  return formatAcademicYear(created);
}

export async function editAcademicYear(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateAcademicYearInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findAcademicYearById(db, id);
  if (!existing) {
    throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  if (input.year && input.year !== existing.year) {
    const duplicate = await findAcademicYearByYear(db, input.year);
    if (duplicate) {
      throw new AppError(
        409,
        "ACADEMIC_YEAR_EXISTS",
        `Tahun ajaran ${input.year} sudah terdaftar.`
      );
    }
  }

  if (input.isActive === true) {
    await deactivateOtherAcademicYears(db, id);
  }

  const updated = await updateAcademicYearById(db, id, input);
  if (!updated) {
    throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "academic_year.update",
    `academic_year:${id.toHexString()}`
  );

  return formatAcademicYear(updated);
}

export async function removeAcademicYear(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findAcademicYearById(db, id);
  if (!existing) {
    throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
  }

  if (existing.isActive) {
    throw new AppError(
      409,
      "ACADEMIC_YEAR_ACTIVE",
      "Tahun ajaran aktif tidak dapat dihapus. Aktifkan tahun ajaran lain terlebih dahulu."
    );
  }

  const used = await isAcademicYearUsed(db, id);
  if (used) {
    throw new AppError(
      409,
      "ACADEMIC_YEAR_IN_USE",
      "Tahun ajaran masih dipakai oleh data kelas atau enrollment dan tidak dapat dihapus."
    );
  }

  await deleteAcademicYearById(db, id);
  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "academic_year.delete",
    `academic_year:${id.toHexString()}`
  );

  return { deleted: true };
}
