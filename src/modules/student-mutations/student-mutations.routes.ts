import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./student-mutations.controller";
import {
  createStudentMutationSchema,
  deleteStudentMutationSchema,
  listStudentMutationsSchema,
  updateStudentMutationSchema,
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
