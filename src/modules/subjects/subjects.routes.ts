import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./subjects.controller";
import {
  createSubjectSchema,
  deleteSubjectSchema,
  listSubjectsSchema,
  updateSubjectSchema,
} from "./subjects.schema";

const subjectsRouter = Router({ mergeParams: true });

subjectsRouter.use(authMiddleware);

subjectsRouter.get(
  "/",
  requireRole("admin", "teacher"),
  validate(listSubjectsSchema),
  listController
);
subjectsRouter.post(
  "/",
  requireRole("admin"),
  validate(createSubjectSchema),
  createController
);
subjectsRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateSubjectSchema),
  updateController
);
subjectsRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteSubjectSchema),
  deleteController
);

export default subjectsRouter;
