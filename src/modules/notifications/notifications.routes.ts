import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { validate } from "../../middlewares/validate";
import {
  listController,
  readAllController,
  readController,
  unreadCountController,
} from "./notifications.controller";
import {
  listNotificationsSchema,
  markNotificationReadSchema,
  notificationParamsSchema,
} from "./notifications.schema";

const notificationsRouter = Router({ mergeParams: true });

notificationsRouter.use(authMiddleware);

notificationsRouter.get("/", validate(listNotificationsSchema), listController);
notificationsRouter.get(
  "/unread-count",
  validate(notificationParamsSchema),
  unreadCountController
);
notificationsRouter.patch(
  "/read-all",
  validate(notificationParamsSchema),
  readAllController
);
notificationsRouter.patch(
  "/:id/read",
  validate(markNotificationReadSchema),
  readController
);

export default notificationsRouter;
