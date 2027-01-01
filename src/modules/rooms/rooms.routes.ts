import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  createController,
  deleteController,
  listController,
  updateController,
} from "./rooms.controller";
import {
  createRoomSchema,
  deleteRoomSchema,
  listRoomsSchema,
  updateRoomSchema,
} from "./rooms.schema";

const roomsRouter = Router({ mergeParams: true });

roomsRouter.use(authMiddleware);

roomsRouter.get(
  "/",
  requireRole("admin", "principal", "teacher", "student"),
  validate(listRoomsSchema),
  listController
);
roomsRouter.post(
  "/",
  requireRole("admin"),
  validate(createRoomSchema),
  createController
);
roomsRouter.patch(
  "/:id",
  requireRole("admin"),
  validate(updateRoomSchema),
  updateController
);
roomsRouter.delete(
  "/:id",
  requireRole("admin"),
  validate(deleteRoomSchema),
  deleteController
);

export default roomsRouter;
