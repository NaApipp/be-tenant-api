import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  addStudentsController,
  createController,
  deleteController,
  listController,
  listStudentsController,
  setHomeroomController,
  updateController,
} from "./classes.controller";
import {
  addClassStudentsSchema,
  createClassSchema,
  deleteClassSchema,
  listClassesSchema,
  listClassStudentsSchema,
  setHomeroomSchema,
  updateClassSchema,
} from "./classes.schema";

const classesRouter = Router({ mergeParams: true });

classesRouter.use(authMiddleware);

classesRouter.get(
  "/",
  requireRole("admin", "teacher"),
  validate(listClassesSchema),
  listController
);
classesRouter.post(
  "/",
  requireRole("admin"),
  validate(createClassSchema),
  createController
);
classesRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateClassSchema),
  updateController
);
classesRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteClassSchema),
  deleteController
);
classesRouter.put(
  "/:id/homeroom",
  requireRole("admin"),
  validate(setHomeroomSchema),
  setHomeroomController
);
classesRouter.get(
  "/:id/students",
  requireRole("admin", "teacher"),
  validate(listClassStudentsSchema),
  listStudentsController
);
classesRouter.post(
  "/:id/students",
  requireRole("admin"),
  validate(addClassStudentsSchema),
  addStudentsController
);

export default classesRouter;
