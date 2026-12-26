import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import { getByIdController, listController } from "./invoices.controller";
import { getInvoiceSchema, listInvoicesSchema } from "./invoices.schema";

const invoicesRouter = Router({ mergeParams: true });

invoicesRouter.use(authMiddleware, requireRole("admin"));

invoicesRouter.get("/", validate(listInvoicesSchema), listController);
invoicesRouter.get("/:id", validate(getInvoiceSchema), getByIdController);

export default invoicesRouter;
