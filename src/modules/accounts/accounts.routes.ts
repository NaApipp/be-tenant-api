import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { validate } from "../../middlewares/validate";
import {
  bulkController,
  createTuAdminController,
  deleteController,
  listController,
  resetPasswordController,
  updateController,
} from "./accounts.controller";
import {
  bulkAccountsSchema,
  createTuAdminSchema,
  deleteAccountSchema,
  listAccountsSchema,
  resetPasswordSchema,
  updateAccountSchema,
} from "./accounts.schema";

const accountsRouter = Router({ mergeParams: true });

accountsRouter.post(
  "/admin",
  superServiceAuthMiddleware,
  validate(createTuAdminSchema),
  createTuAdminController
);

accountsRouter.use(authMiddleware, requireRole("admin"));

accountsRouter.get("/", validate(listAccountsSchema), listController);
accountsRouter.post("/bulk", validate(bulkAccountsSchema), bulkController);
accountsRouter.patch("/:id", validate(updateAccountSchema), updateController);
accountsRouter.delete("/:id", validate(deleteAccountSchema), deleteController);
accountsRouter.post("/:id/reset-password", validate(resetPasswordSchema), resetPasswordController);

export default accountsRouter;
