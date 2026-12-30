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

teachersRouter.use(authMiddleware);

teachersRouter.get("/", requireRole("admin", "principal"), validate(listTeachersSchema), listController);
teachersRouter.post("/", requireRole("admin"), validate(createTeacherSchema), createController);
teachersRouter.get("/import/template", requireRole("admin"), downloadTemplateController);
teachersRouter.post("/import", requireRole("admin"), uploadExcelSingle("file"), importExcelController);
teachersRouter.post("/bulk", requireRole("admin"), validate(bulkCreateTeachersSchema), bulkCreateController);
teachersRouter.get("/:id", requireRole("admin", "principal"), validate(getTeacherSchema), getByIdController);
teachersRouter.patch("/:id", requireRole("admin"), validate(updateTeacherSchema), updateController);
teachersRouter.delete("/:id", requireRole("admin"), validate(deleteTeacherSchema), deleteController);

export default teachersRouter;
