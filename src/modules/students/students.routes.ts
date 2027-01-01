import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { uploadExcelSingle, uploadImageSingle } from "../../middlewares/upload";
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
  uploadPhotoController,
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

studentsRouter.use(authMiddleware);

studentsRouter.post(
  "/:id/photo",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);
studentsRouter.put(
  "/:id/photo",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);
studentsRouter.patch(
  "/:id/photo",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);
studentsRouter.post(
  "/:id/pas-foto",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);
studentsRouter.put(
  "/:id/pas-foto",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);
studentsRouter.patch(
  "/:id/pas-foto",
  requireRole("admin", "student"),
  validate(getStudentSchema),
  uploadImageSingle(["pasFoto", "photo", "foto", "file"]),
  uploadPhotoController
);

studentsRouter.get(
  "/:id",
  requireRole("admin", "teacher"),
  validate(getStudentSchema),
  getByIdController
);

studentsRouter.use(requireRole("admin"));

studentsRouter.get("/", validate(listStudentsSchema), listController);
studentsRouter.post("/", validate(createStudentSchema), createController);
studentsRouter.get("/import/template", downloadTemplateController);
studentsRouter.post("/import", uploadExcelSingle("file"), importExcelController);
studentsRouter.post("/bulk", validate(bulkCreateStudentsSchema), bulkCreateController);
studentsRouter.patch("/:id", validate(updateStudentSchema), updateController);
studentsRouter.delete("/:id", validate(deleteStudentSchema), deleteController);

export default studentsRouter;
