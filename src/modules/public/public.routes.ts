import { Router } from "express";
import { validate } from "../../middlewares/validate";
import {
  publicScheduleController,
  publicSchoolProfileController,
} from "./public.controller";
import { publicScheduleSchema, publicSchoolProfileSchema } from "./public.schema";

const publicRouter = Router({ mergeParams: true });

// Tanpa authMiddleware (endpoint publik per sekolah)
publicRouter.get(
  "/schedule",
  validate(publicScheduleSchema),
  publicScheduleController
);
publicRouter.get(
  "/school-profile",
  validate(publicSchoolProfileSchema),
  publicSchoolProfileController
);

export default publicRouter;
