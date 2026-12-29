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
} from "./students.controller";
import {
  bulkCreateStudentsSchema,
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
studentsRouter.get("/import/template", downloadTemplateController);
studentsRouter.post("/import", uploadExcelSingle("file"), importExcelController);
studentsRouter.post("/bulk", validate(bulkCreateStudentsSchema), bulkCreateController);
studentsRouter.get("/:id", validate(getStudentSchema), getByIdController);
studentsRouter.patch("/:id", validate(updateStudentSchema), updateController);
studentsRouter.delete("/:id", validate(deleteStudentSchema), deleteController);

export default studentsRouter;
