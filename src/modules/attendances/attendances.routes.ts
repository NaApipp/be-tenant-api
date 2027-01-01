import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  bulkUpsertController,
  exportController,
  listController,
  updateController,
} from "./attendances.controller";
import {
  bulkUpsertAttendanceSchema,
  exportAttendancesSchema,
  listAttendancesSchema,
  updateAttendanceSchema,
} from "./attendances.schema";

const attendancesRouter = Router({ mergeParams: true });

attendancesRouter.use(authMiddleware);

attendancesRouter.get(
  "/export",
  requireRole("admin", "principal", "teacher"),
  validate(exportAttendancesSchema),
  exportController
);
attendancesRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(listAttendancesSchema),
  listController
);
attendancesRouter.post(
  "/",
  requireRole("teacher", "admin"),
  validate(bulkUpsertAttendanceSchema),
  bulkUpsertController
);
attendancesRouter.patch(
  "/:id",
  requireRole("teacher", "admin"),
  validate(updateAttendanceSchema),
  updateController
);

export default attendancesRouter;
