import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  getByIdController,
  listController,
  updateController,
} from "./expenses.controller";
import {
  createExpenseSchema,
  deleteExpenseSchema,
  getExpenseSchema,
  listExpensesSchema,
  updateExpenseSchema,
} from "./expenses.schema";

const expensesRouter = Router({ mergeParams: true });

expensesRouter.use(authMiddleware);

expensesRouter.get(
  "/",
  requireRole("admin", "principal"),
  validate(listExpensesSchema),
  listController
);
expensesRouter.get(
  "/:id",
  requireRole("admin", "principal"),
  validate(getExpenseSchema),
  getByIdController
);
expensesRouter.post(
  "/",
  requireRole("admin"),
  validate(createExpenseSchema),
  createController
);
expensesRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateExpenseSchema),
  updateController
);
expensesRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteExpenseSchema),
  deleteController
);

export default expensesRouter;
