import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  certificateController,
  detailController,
  graduateController,
  listController,
  printController,
  updateController,
} from "./alumni.controller";
import {
  getAlumniCertificateSchema,
  getAlumniDetailSchema,
  graduateStudentSchema,
  listAlumniSchema,
  printAlumniCertificateSchema,
  updateAlumniSchema,
} from "./alumni.schema";

const alumniRouter = Router({ mergeParams: true });

alumniRouter.use(authMiddleware);

alumniRouter.get(
  "/",
  requireRole("admin", "principal"),
  validate(listAlumniSchema),
  listController
);
alumniRouter.post(
  "/",
  requireRole("admin"),
  validate(graduateStudentSchema),
  graduateController
);
alumniRouter.get(
  "/:studentId/certificate",
  requireRole("admin", "principal"),
  validate(getAlumniCertificateSchema),
  certificateController
);
alumniRouter.get(
  "/:studentId/print",
  requireRole("admin", "principal"),
  validate(getAlumniCertificateSchema),
  certificateController
);
alumniRouter.post(
  "/:studentId/print",
  requireRole("admin", "principal"),
  validate(printAlumniCertificateSchema),
  printController
);
alumniRouter.get(
  "/:studentId",
  requireRole("admin", "principal"),
  validate(getAlumniDetailSchema),
  detailController
);
alumniRouter.patch(
  "/:studentId",
  requireRole("admin"),
  validate(updateAlumniSchema),
  updateController
);

export default alumniRouter;
