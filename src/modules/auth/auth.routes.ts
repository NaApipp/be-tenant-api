import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import {
  firstLoginChangeController,
  loginController,
  logoutController,
  meController,
  refreshController,
} from "./auth.controller";
import {
  firstLoginChangeSchema,
  loginSchema,
  logoutSchema,
  meSchema,
  refreshSchema,
} from "./auth.schema";

const authRouter = Router({ mergeParams: true });

// Publik
authRouter.post("/login", validate(loginSchema), loginController);
authRouter.post("/refresh", validate(refreshSchema), refreshController);
authRouter.post("/logout", validate(logoutSchema), logoutController);

// Wajib login
authRouter.post(
  "/first-login-change",
  authMiddleware,
  validate(firstLoginChangeSchema),
  firstLoginChangeController
);
authRouter.get("/me", authMiddleware, validate(meSchema), meController);

export default authRouter;
