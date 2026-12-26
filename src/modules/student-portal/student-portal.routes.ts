import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import { getPortalController } from "./student-portal.controller";
import { studentPortalSchema } from "./student-portal.schema";

const studentPortalRouter = Router({ mergeParams: true });

studentPortalRouter.use(authMiddleware, requireRole("student"));

studentPortalRouter.get("/portal", validate(studentPortalSchema), getPortalController);

export default studentPortalRouter;
