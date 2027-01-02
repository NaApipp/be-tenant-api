import { NextFunction, Request, Response, Router } from "express";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { uploadImageSingle } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import {
  getSchoolProfileController,
  updateSchoolProfileController,
  upsertSchoolGarudaLogoController,
  upsertSchoolLogoController,
  upsertSchoolPemdaLogoController,
  upsertSchoolProfilePhotoController,
  upsertSchoolTutWuriLogoController,
} from "./school-profile.controller";
import {
  schoolProfileParamsSchema,
  updateSchoolProfileSchema,
} from "./school-profile.schema";

const schoolProfileRouter = Router({ mergeParams: true });

function hasTenantSchoolClaim(req: Request): boolean {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  const payload = token ? jwt.decode(token) : null;
  return Boolean(payload && typeof payload === "object" && "schoolId" in payload);
}

function schoolProfileReadAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (hasTenantSchoolClaim(req)) {
    authMiddleware(req, res, next);
    return;
  }

  superServiceAuthMiddleware(req, res, next);
}

const requireSchoolAdminOrPrincipal = requireRole("admin", "principal");

function schoolProfileWriteAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (hasTenantSchoolClaim(req)) {
    authMiddleware(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      requireSchoolAdminOrPrincipal(req, res, next);
    });
    return;
  }

  superServiceAuthMiddleware(req, res, next);
}

schoolProfileRouter.get(
  "/",
  // schoolProfileReadAuthMiddleware,
  validate(schoolProfileParamsSchema),
  getSchoolProfileController
);
schoolProfileRouter.put(
  "/",
  schoolProfileWriteAuthMiddleware,
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.patch(
  "/",
  schoolProfileWriteAuthMiddleware,
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.post(
  "/foto",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.put(
  "/foto",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.patch(
  "/foto",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.post(
  "/logo",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.put(
  "/logo",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.patch(
  "/logo",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.post(
  "/logo-pemda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.put(
  "/logo-pemda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.patch(
  "/logo-pemda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.post(
  "/logo-garuda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoGaruda", "logo_garuda", "file"]),
  upsertSchoolGarudaLogoController
);
schoolProfileRouter.put(
  "/logo-garuda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoGaruda", "logo_garuda", "file"]),
  upsertSchoolGarudaLogoController
);
schoolProfileRouter.patch(
  "/logo-garuda",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoGaruda", "logo_garuda", "file"]),
  upsertSchoolGarudaLogoController
);
schoolProfileRouter.post(
  "/logo-tut-wuri",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoTutWuriHandayani", "logo_tut_wuri_handayani", "file"]),
  upsertSchoolTutWuriLogoController
);
schoolProfileRouter.put(
  "/logo-tut-wuri",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoTutWuriHandayani", "logo_tut_wuri_handayani", "file"]),
  upsertSchoolTutWuriLogoController
);
schoolProfileRouter.patch(
  "/logo-tut-wuri",
  schoolProfileWriteAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoTutWuriHandayani", "logo_tut_wuri_handayani", "file"]),
  upsertSchoolTutWuriLogoController
);

export default schoolProfileRouter;
