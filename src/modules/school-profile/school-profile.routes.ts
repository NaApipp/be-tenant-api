import { Router } from "express";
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

schoolProfileRouter.use(superServiceAuthMiddleware);

schoolProfileRouter.get(
  "/",
  validate(schoolProfileParamsSchema),
  getSchoolProfileController
);
schoolProfileRouter.put(
  "/",
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.patch(
  "/",
  validate(updateSchoolProfileSchema),
  updateSchoolProfileController
);
schoolProfileRouter.post(
  "/foto",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.put(
  "/foto",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.patch(
  "/foto",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["fotoProfile", "file"]),
  upsertSchoolProfilePhotoController
);
schoolProfileRouter.post(
  "/logo",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.put(
  "/logo",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.patch(
  "/logo",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logo_sekolah", "logo", "file"]),
  upsertSchoolLogoController
);
schoolProfileRouter.post(
  "/logo-pemda",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.put(
  "/logo-pemda",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);
schoolProfileRouter.patch(
  "/logo-pemda",
  validate(schoolProfileParamsSchema),
  uploadImageSingle(["logoPemda", "logo_pemda", "file"]),
  upsertSchoolPemdaLogoController
);

export default schoolProfileRouter;
