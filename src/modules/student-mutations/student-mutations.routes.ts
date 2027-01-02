import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  printController,
  updateController,
  updateStatusController,
} from "./student-mutations.controller";
import {
  createStudentMutationSchema,
  deleteStudentMutationSchema,
  listStudentMutationsSchema,
  printStudentMutationSchema,
  updateStudentMutationSchema,
  updateStudentMutationStatusSchema,
} from "./student-mutations.schema";

const studentMutationsRouter = Router({ mergeParams: true });

studentMutationsRouter.use(authMiddleware);

studentMutationsRouter.get(
  "/",
  requireRole("admin", "principal"),
  validate(listStudentMutationsSchema),
  listController
);
studentMutationsRouter.post(
  "/",
  requireRole("admin"),
  validate(createStudentMutationSchema),
  createController
);
studentMutationsRouter.get(
  "/:id/print",
  requireRole("admin", "principal"),
  validate(printStudentMutationSchema),
  printController
);
studentMutationsRouter.patch(
  "/:id/status",
  requireRole("admin"),
  validate(updateStudentMutationStatusSchema),
  updateStatusController
);
studentMutationsRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateStudentMutationSchema),
  updateController
);
studentMutationsRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteStudentMutationSchema),
  deleteController
);

export default studentMutationsRouter;
