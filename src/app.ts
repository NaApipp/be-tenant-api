
import express, { Request, Response } from "express"; 
import cors from "cors";
import swaggerRoutes from "./docs/swagger";
import { allowedOrigins } from "./utils/origin";
import { tenantMiddleware } from "./middlewares/tenant";
import { errorMiddleware } from "./middlewares/error";
import apiV1Router from "./routes";
import superServiceAuthRouter from "./modules/superService_auth/auth.routes";
import superServiceSchoolsRouter from "./modules/superService_schools/schools.routes";


const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));
// app.use(originCheck);

app.get("/", (req: Request, res: Response) => {
  res.json({ message: "API Tenant SIMS Active" });
});

// app.use("/api/vendor_auth", authRoutes);
// app.use("/api/message", messageRoutes);
// app.use("/api", adminRoutes);
// app.use("/api", moduleRoutes);
// app.use("/api", schoolRoutes);
// app.use("/api", invoiceRoutes);
// app.use("/api", sidebarRoutes);

app.use("/api/v1/super-service/auth", superServiceAuthRouter);
app.use("/api/v1/super-service/schools", superServiceSchoolsRouter);
app.use("/api/v1/:schoolSlug", tenantMiddleware, apiV1Router);

app.use(swaggerRoutes);

app.use(errorMiddleware);

export default app;