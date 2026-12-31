import { NextFunction, Request, Response, Router } from "express";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../../middlewares/auth";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { uploadImageSingle } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import {
  getSchoolProfileController,
  updateSchoolProfileController,
  upsertSchoolLogoController,
  upsertSchoolPemdaLogoController,
  upsertSchoolProfilePhotoController,
} from "./school-profile.controller";
import {
  schoolProfileParamsSchema,
  updateSchoolProfileSchema,
} from "./school-profile.schema";

const schoolProfileRouter = Router({ mergeParams: true });

function schoolProfileReadAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  const payload = token ? jwt.decode(token) : null;

  if (payload && typeof payload === "object" && "schoolId" in payload) {
    authMiddleware(req, res, next);
    return;
  }

  superServiceAuthMiddleware(req, res, next);
}

schoolProfileRouter.get(
  "/",
  schoolProfileReadAuthMiddleware,
  validate(schoolProfileParamsSchema),
  getSchoolProfileController
);
schoolProfileRouter.put(
  "/",
  superServiceAuthMiddleware,
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.patch(
  "/",
  superServiceAuthMiddleware,
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.post(
  "/foto",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.put(
  "/foto",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.patch(
  "/foto",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.post(
  "/logo",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.put(
  "/logo",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.patch(
  "/logo",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.post(
  "/logo-pemda",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.put(
  "/logo-pemda",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.patch(
  "/logo-pemda",
  superServiceAuthMiddleware,
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);

export default schoolProfileRouter;
