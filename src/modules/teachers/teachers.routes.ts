import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  getByIdController,
  listController,
  updateController,
} from "./teachers.controller";
import {
  createTeacherSchema,
  deleteTeacherSchema,
  getTeacherSchema,
  listTeachersSchema,
  updateTeacherSchema,
} from "./teachers.schema";

const teachersRouter = Router({ mergeParams: true });

teachersRouter.use(authMiddleware, requireRole("admin"));

teachersRouter.get("/", validate(listTeachersSchema), listController);
teachersRouter.post("/", validate(createTeacherSchema), createController);
teachersRouter.get("/:id", validate(getTeacherSchema), getByIdController);
teachersRouter.patch("/:id", validate(updateTeacherSchema), updateController);
teachersRouter.delete("/:id", validate(deleteTeacherSchema), deleteController);

export default teachersRouter;
