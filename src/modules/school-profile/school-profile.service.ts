import { Db, WithId } from "mongodb";
import { SchoolDoc, SchoolProfileDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { toIdString } from "../../utils/objectId";
import { resolveSchoolIdentity } from "./school-profile.constants";
import {
  UpsertSchoolProfileFields,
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
  const identity = resolveSchoolIdentity(profile);

  if (!profile) {
    return {
      schoolId: school?._id ? toIdString(school._id) : null,
      schoolName: school?.name ?? null,
      npsn: identity.npsn,
      fotoProfile: null,
      logo_sekolah: null,
      logoPemda: null,
      logoGaruda: identity.logoGaruda,
      logoTutWuriHandayani: identity.logoTutWuriHandayani,
      nomenklaturKementerian: identity.nomenklaturKementerian,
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
    npsn: _npsn,
    fotoProfile,
    logo_sekolah,
    logoPemda,
    logoGaruda: _logoGaruda,
    logoTutWuriHandayani: _logoTutWuriHandayani,
    nomenklaturKementerian: _nomenklaturKementerian,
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
    npsn: identity.npsn,
    fotoProfile: fotoProfile ?? null,
    logo_sekolah: logo_sekolah ?? null,
    logoPemda: logoPemda ?? null,
    logoGaruda: identity.logoGaruda,
    logoTutWuriHandayani: identity.logoTutWuriHandayani,
    nomenklaturKementerian: identity.nomenklaturKementerian,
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
  const fields: UpsertSchoolProfileFields = {};
  if (input.npsn !== undefined) fields.npsn = input.npsn;
  if (input.visi !== undefined) fields.visi = input.visi;
  if (input.misi !== undefined) fields.misi = input.misi;
  if (input.kopBaris1 !== undefined) fields.kopBaris1 = input.kopBaris1;
  if (input.kopBaris2 !== undefined) fields.kopBaris2 = input.kopBaris2;
  if (input.alamatLengkap !== undefined) fields.alamatLengkap = input.alamatLengkap;
  if (input.teleponEmailKop !== undefined) fields.teleponEmailKop = input.teleponEmailKop;
  if (input.logoGaruda !== undefined) {
    fields.logoGaruda = input.logoGaruda === "" ? null : input.logoGaruda;
  }
  if (input.logoTutWuriHandayani !== undefined) {
    fields.logoTutWuriHandayani =
      input.logoTutWuriHandayani === "" ? null : input.logoTutWuriHandayani;
  }
  if (input.nomenklaturKementerian !== undefined) {
    fields.nomenklaturKementerian =
      input.nomenklaturKementerian === "" ? null : input.nomenklaturKementerian;
  }

  const updated = await upsertSchoolProfile(db, fields, actorUserId);
  return formatSchoolProfile(updated, school);
}

async function updateProfileImageField(
  db: Db,
  actorUserId: string,
  field:
    | "fotoProfile"
    | "logo_sekolah"
    | "logoPemda"
    | "logoGaruda"
    | "logoTutWuriHandayani",
  file: Express.Multer.File,
  emptyMessage: string,
  school?: SchoolDoc
) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", emptyMessage);
  }

  const dataUrl = toDataUrl(file);
  const updated = await upsertSchoolProfile(
    db,
    { [field]: dataUrl },
    actorUserId
  );
  return formatSchoolProfile(updated, school);
}

export async function updateSchoolProfilePhoto(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  return updateProfileImageField(
    db,
    actorUserId,
    "fotoProfile",
    file,
    "File gambar wajib diunggah.",
    school
  );
}

export async function updateSchoolLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  return updateProfileImageField(
    db,
    actorUserId,
    "logo_sekolah",
    file,
    "File gambar logo wajib diunggah.",
    school
  );
}

export async function updateSchoolPemdaLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  return updateProfileImageField(
    db,
    actorUserId,
    "logoPemda",
    file,
    "File gambar logo pemda wajib diunggah.",
    school
  );
}

export async function updateSchoolGarudaLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  return updateProfileImageField(
    db,
    actorUserId,
    "logoGaruda",
    file,
    "File gambar logo Garuda wajib diunggah.",
    school
  );
}

export async function updateSchoolTutWuriLogo(
  db: Db,
  actorUserId: string,
  file: Express.Multer.File,
  school?: SchoolDoc
) {
  return updateProfileImageField(
    db,
    actorUserId,
    "logoTutWuriHandayani",
    file,
    "File gambar logo Tut Wuri Handayani wajib diunggah.",
    school
  );
}