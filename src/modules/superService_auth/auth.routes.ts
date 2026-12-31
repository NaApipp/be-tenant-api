import { Router } from "express";
import { superServiceAuthMiddleware } from "../../middlewares/superServiceAuth";
import { changePassword, login, logout, me } from "./auth.controller";

const superServiceAuthRouter = Router();

superServiceAuthRouter.post("/login", login);
superServiceAuthRouter.post("/logout", logout);
superServiceAuthRouter.get("/me", superServiceAuthMiddleware, me);
superServiceAuthRouter.post("/change-password", superServiceAuthMiddleware, changePassword);

export default superServiceAuthRouter;
