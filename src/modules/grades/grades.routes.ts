import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./grades.controller";
import {
  createGradeSchema,
  deleteGradeSchema,
  listGradesSchema,
  updateGradeSchema,
} from "./grades.schema";

const gradesRouter = Router({ mergeParams: true });

gradesRouter.use(authMiddleware);

gradesRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(listGradesSchema),
  listController
);
gradesRouter.post(
  "/",
  requireRole("teacher"),
  validate(createGradeSchema),
  createController
);
gradesRouter.patch(
  "/:id",
  requireRole("teacher"),
  validate(updateGradeSchema),
  updateController
);
gradesRouter.delete(
  "/:id",
  requireRole("teacher"),
  validate(deleteGradeSchema),
  deleteController
);

export default gradesRouter;
