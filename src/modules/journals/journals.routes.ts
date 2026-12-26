import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./journals.controller";
import {
  createJournalSchema,
  deleteJournalSchema,
  listJournalsSchema,
  updateJournalSchema,
} from "./journals.schema";

const journalsRouter = Router({ mergeParams: true });

journalsRouter.use(authMiddleware);

journalsRouter.get(
  "/",
  requireRole("admin", "principal", "teacher"),
  validate(listJournalsSchema),
  listController
);
journalsRouter.post(
  "/",
  requireRole("teacher"),
  validate(createJournalSchema),
  createController
);
journalsRouter.patch(
  "/:id",
  requireRole("teacher"),
  validate(updateJournalSchema),
  updateController
);
journalsRouter.delete(
  "/:id",
  requireRole("teacher"),
  validate(deleteJournalSchema),
  deleteController
);

export default journalsRouter;
