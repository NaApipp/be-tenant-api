import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  getScheduleSettingsController,
  upsertScheduleSettingsController,
} from "./schedule-settings.controller";
import {
  getScheduleSettingsSchema,
  upsertScheduleSettingsSchema,
} from "./schedule-settings.schema";

const scheduleSettingsRouter = Router({ mergeParams: true });

scheduleSettingsRouter.use(authMiddleware);

scheduleSettingsRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(getScheduleSettingsSchema),
  getScheduleSettingsController
);

scheduleSettingsRouter.put(
  "/",
  requireRole("admin"),
  validate(upsertScheduleSettingsSchema),
  upsertScheduleSettingsController
);

export default scheduleSettingsRouter;
