import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import { batchPromotionController } from "./promotions.controller";
import { batchPromotionSchema } from "./promotions.schema";

const promotionsRouter = Router({ mergeParams: true });

promotionsRouter.use(authMiddleware, requireRole("admin"));

promotionsRouter.post(
  "/batch",
  validate(batchPromotionSchema),
  batchPromotionController
);

export default promotionsRouter;
