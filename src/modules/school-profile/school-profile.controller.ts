import { Request, Response, NextFunction } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import { UpdateSchoolProfileInput } from "./school-profile.schema";
import * as schoolProfileService from "./school-profile.service";

function getTenantContext(res: Response) {
  const db = res.locals.db;
  const school = res.locals.school;
  if (!db) {
    throw new AppError(
      500,
      "TENANT_CONTEXT_MISSING",
      "Konteks database tenant tidak tersedia."
    );
  }
  return { db, school };
}

function getContext(res: Response) {
  const { db, school } = getTenantContext(res);
  const superUser = res.locals.superServiceUser;
  if (!superUser) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan login sebagai super_service.");
  }
  return { db, school, actorId: superUser._id };
}

export async function getSchoolProfileController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school } = getTenantContext(res);
    const data = await schoolProfileService.getSchoolProfileData(db, school);
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function updateSchoolProfileController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school, actorId } = getContext(res);
    const data = await schoolProfileService.updateSchoolProfileData(
      db,
      actorId,
      req.body as UpdateSchoolProfileInput,
      school
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function upsertSchoolProfilePhotoController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school, actorId } = getContext(res);
    if (!req.file) {
      throw new AppError(
        400,
        "FILE_REQUIRED",
        "File gambar wajib diunggah pada field 'fotoProfile' atau 'file'."
      );
    }
    const data = await schoolProfileService.updateSchoolProfilePhoto(
      db,
      actorId,
      req.file,
      school
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function upsertSchoolLogoController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school, actorId } = getContext(res);
    if (!req.file) {
      throw new AppError(
        400,
        "FILE_REQUIRED",
        "File gambar logo wajib diunggah pada field 'logo_sekolah', 'logo', atau 'file'."
      );
    }
    const data = await schoolProfileService.updateSchoolLogo(
      db,
      actorId,
      req.file,
      school
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}

export async function upsertSchoolPemdaLogoController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { db, school, actorId } = getContext(res);
    if (!req.file) {
      throw new AppError(
        400,
        "FILE_REQUIRED",
        "File gambar logo pemda wajib diunggah pada field 'logoPemda', 'logo_pemda', atau 'file'."
      );
    }
    const data = await schoolProfileService.updateSchoolPemdaLogo(
      db,
      actorId,
      req.file,
      school
    );
    sendSuccess(res, data, 200);
  } catch (err) {
    next(err);
  }
}
