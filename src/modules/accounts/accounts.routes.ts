import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  bulkController,
  listController,
  resetPasswordController,
  updateController,
} from "./accounts.controller";
import {
  bulkAccountsSchema,
  listAccountsSchema,
  resetPasswordSchema,
  updateAccountSchema,
} from "./accounts.schema";

const accountsRouter = Router({ mergeParams: true });

accountsRouter.use(authMiddleware, requireRole("admin"));

accountsRouter.get("/", validate(listAccountsSchema), listController);
accountsRouter.post("/bulk", validate(bulkAccountsSchema), bulkController);
accountsRouter.patch("/:id", validate(updateAccountSchema), updateController);
accountsRouter.post("/:id/reset-password", validate(resetPasswordSchema), resetPasswordController);

export default accountsRouter;
