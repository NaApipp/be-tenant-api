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
      visi: null,
      misi: null,
      updatedAt: null,
    };
  }

  const {
    _id,
    fotoProfile,
    logo_sekolah,
    visi,
    misi,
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
    visi: visi ?? null,
    misi: misi ?? null,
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
  const fields: Partial<Pick<SchoolProfileDoc, "visi" | "misi">> = {};
  if (input.visi !== undefined) fields.visi = input.visi;
  if (input.misi !== undefined) fields.misi = input.misi;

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
