import { Router } from "express";
import authRouter from "../modules/auth/auth.routes";
import academicYearsRouter from "../modules/academic-years/academic-years.routes";
import subjectsRouter from "../modules/subjects/subjects.routes";
import teachersRouter from "../modules/teachers/teachers.routes";
import classesRouter from "../modules/classes/classes.routes";
import studentsRouter from "../modules/students/students.routes";
import accountsRouter from "../modules/accounts/accounts.routes";
import invoicesRouter from "../modules/invoices/invoices.routes";
import schedulesRouter from "../modules/schedules/schedules.routes";
import attendancesRouter from "../modules/attendances/attendances.routes";
import gradesRouter from "../modules/grades/grades.routes";
import journalsRouter from "../modules/journals/journals.routes";
import announcementsRouter from "../modules/announcements/announcements.routes";
import principalRouter from "../modules/principal/principal.routes";
import studentPortalRouter from "../modules/student-portal/student-portal.routes";
import publicRouter from "../modules/public/public.routes";

const apiV1Router = Router({ mergeParams: true });

apiV1Router.use("/auth", authRouter);
apiV1Router.use("/academic-years", academicYearsRouter);
apiV1Router.use("/subjects", subjectsRouter);
apiV1Router.use("/teachers", teachersRouter);
apiV1Router.use("/classes", classesRouter);
apiV1Router.use("/students", studentsRouter);
apiV1Router.use("/accounts", accountsRouter);
apiV1Router.use("/invoices", invoicesRouter);
apiV1Router.use("/schedules", schedulesRouter);
apiV1Router.use("/attendances", attendancesRouter);
apiV1Router.use("/grades", gradesRouter);
apiV1Router.use("/journals", journalsRouter);
apiV1Router.use("/announcements", announcementsRouter);
apiV1Router.use("/principal", principalRouter);
apiV1Router.use("/student", studentPortalRouter);
apiV1Router.use("/public", publicRouter);

export default apiV1Router;
