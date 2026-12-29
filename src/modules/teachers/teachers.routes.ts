import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { uploadExcelSingle } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import {
  bulkCreateController,
  createController,
  deleteController,
  downloadTemplateController,
  getByIdController,
  importExcelController,
  listController,
  updateController,
} from "./teachers.controller";
import {
  bulkCreateTeachersSchema,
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
teachersRouter.get("/import/template", downloadTemplateController);
teachersRouter.post("/import", uploadExcelSingle("file"), importExcelController);
teachersRouter.post("/bulk", validate(bulkCreateTeachersSchema), bulkCreateController);
teachersRouter.get("/:id", validate(getTeacherSchema), getByIdController);
teachersRouter.patch("/:id", validate(updateTeacherSchema), updateController);
teachersRouter.delete("/:id", validate(deleteTeacherSchema), deleteController);

export default teachersRouter;
