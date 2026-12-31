import { Router } from "express";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { validate } from "../../middlewares/validate";
import { listSchoolsController } from "./schools.controller";
import { listSuperServiceSchoolsSchema } from "./schools.schema";

const superServiceSchoolsRouter = Router();

superServiceSchoolsRouter.use(superServiceAuthMiddleware);

superServiceSchoolsRouter.get(
  "/",
  validate(listSuperServiceSchoolsSchema),
  listSchoolsController
);

export default superServiceSchoolsRouter;
