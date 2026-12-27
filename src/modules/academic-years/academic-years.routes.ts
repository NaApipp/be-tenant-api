import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./academic-years.controller";
import {
  createAcademicYearSchema,
  deleteAcademicYearSchema,
  listAcademicYearsSchema,
  updateAcademicYearSchema,
} from "./academic-years.schema";

const academicYearsRouter = Router({ mergeParams: true });

academicYearsRouter.use(authMiddleware);

academicYearsRouter.get(
  "/",
  requireRole("admin", "teacher"),
  validate(listAcademicYearsSchema),
  listController
);
academicYearsRouter.post(
  "/",
  requireRole("admin"),
  validate(createAcademicYearSchema),
  createController
);
academicYearsRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateAcademicYearSchema),
  updateController
);
academicYearsRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteAcademicYearSchema),
  deleteController
);

export default academicYearsRouter;
