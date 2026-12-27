import { Router } from "express";
import { authMiddleware } from "../../lib/middleware/authMiddleware";
import { changePassword, login, logout, me } from "./auth.controller";

const superServiceAuthRouter = Router();

superServiceAuthRouter.post("/login", login);
superServiceAuthRouter.post("/logout", logout);
superServiceAuthRouter.get("/me", authMiddleware, me);
superServiceAuthRouter.post("/change-password", authMiddleware, changePassword);

export default superServiceAuthRouter;
