import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  getAssessmentMonitoringController,
  getMonitoringSubjectScoresController,
  sendAssessmentRemindersController,
} from "./monitoring.controller";
import {
  monitoringOverviewSchema,
  monitoringSubjectScoresSchema,
  sendMonitoringRemindersSchema,
} from "./monitoring.schema";

const monitoringRouter = Router({ mergeParams: true });

monitoringRouter.use(authMiddleware);
monitoringRouter.use(requireRole("admin", "principal"));

monitoringRouter.get(
  "/penilaian",
  validate(monitoringOverviewSchema),
  getAssessmentMonitoringController
);

monitoringRouter.get(
  "/penilaian/classes/:classId/subjects/:subjectId/scores",
  validate(monitoringSubjectScoresSchema),
  getMonitoringSubjectScoresController
);

monitoringRouter.post(
  "/penilaian/reminders",
  validate(sendMonitoringRemindersSchema),
  sendAssessmentRemindersController
);

export default monitoringRouter;
