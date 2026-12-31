import { Db, WithId } from "mongodb";
import { SchoolDoc, SchoolProfileDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { toIdString } from "../../utils/objectId";
import {
  findSchoolProfile,
  upsertSchoolProfile,
} from "./school-profile.repository";
import { UpdateSchoolProfileInput } from "./school-profile.schema";

function toDataUrl(file: Express.Multer.File): string {
  const mime =
    file.mimetype && file.mimetype.startsWith("image/")
      ? file.mimetype
      : "image/png";
  const base64 = file.buffer.toString("base64");
  return `data:${mime};base64,${base64}`;
}

function formatSchoolProfile(
  profile: WithId<SchoolProfileDoc> | null,
  school?: SchoolDoc
) {
  if (!profile) {
    return {
      schoolId: school?._id ? toIdString(school._id) : null,
      schoolName: school?.name ?? null,
      fotoProfile: null,
      logo_sekolah: null,
      logoPemda: null,
      visi: null,
      misi: null,
      kopBaris1: null,
      kopBaris2: null,
      alamatLengkap: null,
      teleponEmailKop: null,
      updatedAt: null,
    };
  }

  const {
    _id,
    fotoProfile,
    logo_sekolah,
    logoPemda,
    visi,
    misi,
    kopBaris1,
    kopBaris2,
    alamatLengkap,
    teleponEmailKop,
    updatedBy,
    createdAt,
    updatedAt,
    ...rest
  } = profile;
  return {
    id: toIdString(_id),
    schoolId: school?._id ? toIdString(school._id) : null,
    schoolName: school?.name ?? null,
    fotoProfile: fotoProfile ?? null,
    logo_sekolah: logo_sekolah ?? null,
    logoPemda: logoPemda ?? null,
    visi: visi ?? null,
    misi: misi ?? null,
    kopBaris1: kopBaris1 ?? null,
    kopBaris2: kopBaris2 ?? null,
    alamatLengkap: alamatLengkap ?? null,
    teleponEmailKop: teleponEmailKop ?? null,
    ...rest,
    updatedBy: updatedBy ?? null,
    createdAt: createdAt ?? null,
    updatedAt: updatedAt ?? null,
  };
}

export async function getSchoolProfileData(db: Db, school?: SchoolDoc) {
  const profile = await findSchoolProfile(db);
  return formatSchoolProfile(profile, school);
}

export async function updateSchoolProfileData(
  db: Db,
  actorUserId: string,
  input: UpdateSchoolProfileInput,
  school?: SchoolDoc
) {
  const fields: Partial<
    Pick<
      SchoolProfileDoc,
      "visi" | "misi" | "kopBaris1" | "kopBaris2" | "alamatLengkap" | "teleponEmailKop"
    >
  > = {};
  if (input.visi !== undefined) fields.visi = input.visi;
  if (input.misi !== undefined) fields.misi = input.misi;
  if (input.kopBaris1 !== undefined) fields.kopBaris1 = input.kopBaris1;
  if (input.kopBaris2 !== undefined) fields.kopBaris2 = input.kopBaris2;
  if (input.alamatLengkap !== undefined) fields.alamatLengkap = input.alamatLengkap;
  if (input.teleponEmailKop !== undefined) fields.teleponEmailKop = input.teleponEmailKop;

  const updated = await upsertSchoolProfile(db, fields, actorUserId);
  return formatSchoolProfile(updated, school);
}

export async function updateSchoolProfilePhoto(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", "File gambar wajib diunggah.");
  }

  const dataUrl = toDataUrl(file);
  const updated = await upsertSchoolProfile(
    db,
    { fotoProfile: dataUrl },
    actorUserId
  );
  return formatSchoolProfile(updated, school);
}

export async function updateSchoolLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", "File gambar logo wajib diunggah.");
  }

  const dataUrl = toDataUrl(file);
  const updated = await upsertSchoolProfile(
    db,
    { logo_sekolah: dataUrl },
    actorUserId
  );
  return formatSchoolProfile(updated, school);
}

export async function updateSchoolPemdaLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", "File gambar logo pemda wajib diunggah.");
  }

  const dataUrl = toDataUrl(file);
  const updated = await upsertSchoolProfile(
    db,
    { logoPemda: dataUrl },
    actorUserId
  );
  return formatSchoolProfile(updated, school);
}
