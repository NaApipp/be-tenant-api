import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import { validate } from "../../middlewares/validate";
import {
  detailController,
  getSettingsController,
  homeroomForwardController,
  homeroomSubmissionsController,
  homeroomValidateController,
  listController,
  myReportCardsController,
  notifyHomeroomController,
  printClassController,
  printController,
  submitSubjectController,
  updateSettingsController,
} from "./report-cards.controller";
import {
  getReportCardSettingsSchema,
  homeroomForwardSchema,
  homeroomSubmissionsQuerySchema,
  homeroomValidateSchema,
  listReportCardsSchema,
  myReportCardsQuerySchema,
  notifyHomeroomSchema,
  printClassReportCardsSchema,
  printReportCardSchema,
  reportCardIdSchema,
  submitSubjectGradesSchema,
  updateReportCardSettingsSchema,
} from "./report-cards.schema";

const reportCardsRouter = Router({ mergeParams: true });

reportCardsRouter.use(authMiddleware);

// 1. Guru Mapel: kirim nilai ke wali kelas
reportCardsRouter.post(
  "/submit-subject",
  requireRole("teacher"),
  validate(submitSubjectGradesSchema),
  submitSubjectController
);

// 2. Wali Kelas: lihat status submission mapel, validasi, dan arahkan ke TU
reportCardsRouter.get(
  "/homeroom/submissions",
  requireRole("teacher"),
  validate(homeroomSubmissionsQuerySchema),
  homeroomSubmissionsController
);
reportCardsRouter.post(
  "/homeroom/validate",
  requireRole("teacher"),
  validate(homeroomValidateSchema),
  homeroomValidateController
);
reportCardsRouter.post(
  "/homeroom/forward-to-tu",
  requireRole("teacher"),
  validate(homeroomForwardSchema),
  homeroomForwardController
);
reportCardsRouter.post(
  "/notify-homeroom",
  requireRole("admin", "principal", "teacher"),
  validate(notifyHomeroomSchema),
  notifyHomeroomController
);

// 3. Pengaturan administrasi & pengesahan rapor sekolah
reportCardsRouter.get(
  "/settings",
  requireRole("admin", "principal", "teacher"),
  validate(getReportCardSettingsSchema),
  getSettingsController
);
reportCardsRouter.put(
  "/settings",
  requireRole("admin", "principal"),
  validate(updateReportCardSettingsSchema),
  updateSettingsController
);

// 4. Siswa: akses E-Rapor yang sudah diterbitkan
reportCardsRouter.get(
  "/my",
  requireRole("student"),
  validate(myReportCardsQuerySchema),
  myReportCardsController
);

// 5. TU (admin), Kepala Sekolah, & Wali Kelas: list & detail E-Rapor
reportCardsRouter.get(
  "/",
  requireRole("admin", "principal", "teacher"),
  validate(listReportCardsSchema),
  listController
);
reportCardsRouter.get(
  "/:id",
  requireRole("admin", "principal", "teacher", "student"),
  validate(reportCardIdSchema),
  detailController
);

// 6. Wali Kelas: cetak E-Rapor (single & per kelas) sekaligus menerbitkan ke siswa
reportCardsRouter.post(
  "/:id/print",
  requireRole("teacher"),
  validate(printReportCardSchema),
  printController
);
reportCardsRouter.post(
  "/class/:classId/print",
  requireRole("teacher"),
  validate(printClassReportCardsSchema),
  printClassController
);

export default reportCardsRouter;
