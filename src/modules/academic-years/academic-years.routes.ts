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

academicYearsRouter.use(authMiddleware, requireRole("admin"));

academicYearsRouter.get("/", validate(listAcademicYearsSchema), listController);
academicYearsRouter.post("/", validate(createAcademicYearSchema), createController);
academicYearsRouter.patch("/:id", validate(updateAcademicYearSchema), updateController);
academicYearsRouter.delete("/:id", validate(deleteAcademicYearSchema), deleteController);

export default academicYearsRouter;
