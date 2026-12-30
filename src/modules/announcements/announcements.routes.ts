import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  targetsController,
  updateController,
} from "./announcements.controller";
import {
  createAnnouncementSchema,
  deleteAnnouncementSchema,
  getAnnouncementTargetsSchema,
  listAnnouncementsSchema,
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
