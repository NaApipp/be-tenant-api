import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import {
  firstLoginChangeController,
  forgotPasswordController,
  loginController,
  logoutController,
  meController,
  refreshController,
  setSecurityPinController,
} from "./auth.controller";
import {
  firstLoginChangeSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  meSchema,
  refreshSchema,
  setSecurityPinSchema,
} from "./auth.schema";

const authRouter = Router({ mergeParams: true });

// Publik
authRouter.post("/login", validate(loginSchema), loginController);
authRouter.post("/refresh", validate(refreshSchema), refreshController);
authRouter.post("/logout", validate(logoutSchema), logoutController);
authRouter.post("/forgot-password", validate(forgotPasswordSchema), forgotPasswordController);

// Wajib login
authRouter.post(
  "/first-login-change",
  authMiddleware,
  validate(firstLoginChangeSchema),
  firstLoginChangeController
);
authRouter.post(
  "/security-pin",
  authMiddleware,
  validate(setSecurityPinSchema),
  setSecurityPinController
);
authRouter.get("/me", authMiddleware, validate(meSchema), meController);

export default authRouter;
