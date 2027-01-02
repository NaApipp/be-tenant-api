import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  archiveController,
  createController,
  deleteController,
  detailController,
  listController,
  notifyController,
  publishController,
  targetsController,
  updateController,
} from "./announcements.controller";
import {
  announcementActionSchema,
  createAnnouncementSchema,
  deleteAnnouncementSchema,
  getAnnouncementByIdSchema,
  getAnnouncementTargetsSchema,
  listAnnouncementsSchema,
  notifyAnnouncementSchema,
  updateAnnouncementSchema,
} from "./announcements.schema";

const announcementsRouter = Router({ mergeParams: true });

announcementsRouter.use(authMiddleware);

announcementsRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(listAnnouncementsSchema),
  listController
);
announcementsRouter.get(
  "/targets",
  requireRole("admin", "principal", "teacher"),
  validate(getAnnouncementTargetsSchema),
  targetsController
);
announcementsRouter.get(
  "/:id",
  requireRole("admin", "principal", "teacher", "student"),
  validate(getAnnouncementByIdSchema),
  detailController
);
announcementsRouter.post(
  "/:id/publish",
  requireRole("admin", "principal"),
  validate(announcementActionSchema),
  publishController
);
announcementsRouter.post(
  "/:id/archive",
  requireRole("admin", "principal"),
  validate(announcementActionSchema),
  archiveController
);
announcementsRouter.post(
  "/:id/notify",
  requireRole("admin", "principal"),
  validate(notifyAnnouncementSchema),
  notifyController
);
announcementsRouter.post(
  "/",
  requireRole("admin", "principal", "teacher"),
  validate(createAnnouncementSchema),
  createController
);
announcementsRouter.patch(
  "/:id",
  requireRole("admin", "principal"),
  validate(updateAnnouncementSchema),
  updateController
);
announcementsRouter.delete(
  "/:id",
  requireRole("admin", "principal"),
  validate(deleteAnnouncementSchema),
  deleteController
);

export default announcementsRouter;
