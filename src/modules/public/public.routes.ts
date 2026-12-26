import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { publicScheduleController } from "./public.controller";
import { publicScheduleSchema } from "./public.schema";

const publicRouter = Router({ mergeParams: true });

// Tanpa authMiddleware (endpoint publik per sekolah)
publicRouter.get(
  "/schedule",
  validate(publicScheduleSchema),
  publicScheduleController
);

export default publicRouter;
