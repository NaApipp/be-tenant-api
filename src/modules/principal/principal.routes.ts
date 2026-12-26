import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import { dashboardSummaryController } from "./principal.controller";
import { dashboardSummarySchema } from "./principal.schema";

const principalRouter = Router({ mergeParams: true });

principalRouter.use(authMiddleware, requireRole("principal"));

principalRouter.get(
  "/dashboard-summary",
  validate(dashboardSummarySchema),
  dashboardSummaryController
);

export default principalRouter;
