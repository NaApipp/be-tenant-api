import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  bulkCreateController,
  createController,
  deleteController,
  listController,
  updateController,
} from "./schedules.controller";
import {
  bulkCreateSchedulesSchema,
  createScheduleSchema,
  deleteScheduleSchema,
  listSchedulesSchema,
  updateScheduleSchema,
} from "./schedules.schema";

const schedulesRouter = Router({ mergeParams: true });

schedulesRouter.use(authMiddleware);

schedulesRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(listSchedulesSchema),
  listController
);
schedulesRouter.post(
  "/",
  requireRole("admin"),
  validate(createScheduleSchema),
  createController
);
schedulesRouter.post(
  "/bulk",
  requireRole("admin"),
  validate(bulkCreateSchedulesSchema),
  bulkCreateController
);
schedulesRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateScheduleSchema),
  updateController
);
schedulesRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteScheduleSchema),
  deleteController
);

export default schedulesRouter;
