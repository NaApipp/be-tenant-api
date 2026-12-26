import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  addStudentsController,
  createController,
  deleteController,
  listController,
  listStudentsController,
  setHomeroomController,
  updateController,
} from "./classes.controller";
import {
  addClassStudentsSchema,
  createClassSchema,
  deleteClassSchema,
  listClassesSchema,
  listClassStudentsSchema,
  setHomeroomSchema,
  updateClassSchema,
} from "./classes.schema";

const classesRouter = Router({ mergeParams: true });

classesRouter.use(authMiddleware, requireRole("admin"));

classesRouter.get("/", validate(listClassesSchema), listController);
classesRouter.post("/", validate(createClassSchema), createController);
classesRouter.patch("/:id", validate(updateClassSchema), updateController);
classesRouter.delete("/:id", validate(deleteClassSchema), deleteController);
classesRouter.put("/:id/homeroom", validate(setHomeroomSchema), setHomeroomController);
classesRouter.get("/:id/students", validate(listClassStudentsSchema), listStudentsController);
classesRouter.post("/:id/students", validate(addClassStudentsSchema), addStudentsController);

export default classesRouter;
