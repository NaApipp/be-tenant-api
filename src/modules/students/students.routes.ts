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
} from "./students.controller";
import {
  createStudentSchema,
  deleteStudentSchema,
  getStudentSchema,
  listStudentsSchema,
  updateStudentSchema,
} from "./students.schema";

const studentsRouter = Router({ mergeParams: true });

studentsRouter.use(authMiddleware, requireRole("admin"));

studentsRouter.get("/", validate(listStudentsSchema), listController);
studentsRouter.post("/", validate(createStudentSchema), createController);
studentsRouter.get("/:id", validate(getStudentSchema), getByIdController);
studentsRouter.patch("/:id", validate(updateStudentSchema), updateController);
studentsRouter.delete("/:id", validate(deleteStudentSchema), deleteController);

export default studentsRouter;
