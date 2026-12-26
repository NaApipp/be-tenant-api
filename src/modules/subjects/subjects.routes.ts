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

subjectsRouter.use(authMiddleware, requireRole("admin"));

subjectsRouter.get("/", validate(listSubjectsSchema), listController);
subjectsRouter.post("/", validate(createSubjectSchema), createController);
subjectsRouter.patch("/:id", validate(updateSubjectSchema), updateController);
subjectsRouter.delete("/:id", validate(deleteSubjectSchema), deleteController);

export default subjectsRouter;
