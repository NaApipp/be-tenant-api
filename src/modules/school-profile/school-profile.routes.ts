import { Router } from "express";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { uploadImageSingle } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import {
  getSchoolProfileController,
  updateSchoolProfileController,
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

export default schoolProfileRouter;
