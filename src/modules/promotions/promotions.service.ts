import { Db, ObjectId } from "mongodb";
import { getTenantCollections } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import { BatchPromotionInput } from "./promotions.schema";

export async function executeBatchPromotion(
  db: Db,
  actorUserIdHex: string,
  input: BatchPromotionInput
) {
  const { academicYears, classes, enrollments, students, auditLogs } =
    getTenantCollections(db);

  const actorUserId = parseObjectId(actorUserIdHex, "userId");
  const sourceYearId = parseObjectId(input.sourceAcademicYearId, "sourceAcademicYearId");
  const sourceYear = await academicYears.findOne({ _id: sourceYearId });
  if (!sourceYear) {
    throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran asal tidak ditemukan.");
  }

  let targetYearId: ObjectId | null = null;
  if (input.targetAcademicYearId) {
    targetYearId = parseObjectId(input.targetAcademicYearId, "targetAcademicYearId");
    const targetYear = await academicYears.findOne({ _id: targetYearId });
    if (!targetYear) {
      throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tujuan tidak ditemukan.");
    }
  }

  const processed: Array<{
    studentId: string;
    decision: string;
    targetClassId: string | null;
    graduated: boolean;
  }> = [];
  const failed: Array<{
    index: number;
    studentId: string;
    code: string;
    message: string;
  }> = [];

  const now = new Date();
  const defaultGradDate =
    input.defaultGraduationDate ?? now.toISOString().slice(0, 10);

  for (let i = 0; i < input.items.length; i += 1) {
    const item = input.items[i];
    try {
      const studentId = parseObjectId(item.studentId, "studentId");
      const student = await students.findOne({ _id: studentId });
      if (!student) {
        throw new AppError(404, "STUDENT_NOT_FOUND", "Siswa tidak ditemukan.");
      }

      if (item.decision === "lulus") {
        const sourceEnrollment = await enrollments.findOne({
          studentId,
          academicYearId: sourceYearId,
        });
        const sourceClass = sourceEnrollment
          ? await classes.findOne({ _id: sourceEnrollment.classId })
          : null;

        if (!sourceClass) {
          throw new AppError(
            400,
            "SOURCE_CLASS_NOT_FOUND",
            "Siswa tidak memiliki kelas pada tahun ajaran asal untuk proses kelulusan."
          );
        }

        const gradDate = item.graduationDate ?? defaultGradDate;
        await students.updateOne(
          { _id: studentId },
          {
            $set: {
              graduation: {
                status: "graduated",
                academicYearId: sourceYear._id,
                academicYear: sourceYear.year,
                graduationYear: gradDate.slice(0, 4),
                graduationDate: gradDate,
                classId: sourceClass._id,
                className: sourceClass.name,
                major: sourceClass.major ?? null,
                notes: item.notes ?? null,
                graduatedAt: now,
                graduatedBy: actorUserId,
              },
              updatedAt: now,
            },
          }
        );

        processed.push({
          studentId: item.studentId,
          decision: item.decision,
          targetClassId: null,
          graduated: true,
        });
        continue;
      }

      if (item.decision === "tidak_lulus") {
        processed.push({
          studentId: item.studentId,
          decision: item.decision,
          targetClassId: null,
          graduated: false,
        });
        continue;
      }

      // naik_kelas atau tinggal_kelas
      if (!targetYearId) {
        throw new AppError(
          400,
          "TARGET_YEAR_REQUIRED",
          "targetAcademicYearId wajib diisi untuk kenaikan/tinggal kelas."
        );
      }
      if (!item.targetClassId) {
        throw new AppError(
          400,
          "TARGET_CLASS_REQUIRED",
          "targetClassId wajib diisi untuk kenaikan/tinggal kelas."
        );
      }

      const targetClassId = parseObjectId(item.targetClassId, "targetClassId");
      const targetClass = await classes.findOne({
        _id: targetClassId,
        academicYearId: targetYearId,
      });
      if (!targetClass) {
        throw new AppError(
          404,
          "TARGET_CLASS_NOT_FOUND",
          "Kelas tujuan tidak ditemukan pada tahun ajaran tujuan."
        );
      }

      await enrollments.updateOne(
        { studentId, academicYearId: targetYearId },
        {
          $set: { classId: targetClassId },
          $setOnInsert: { studentId, academicYearId: targetYearId, createdAt: now },
        },
        { upsert: true }
      );

      processed.push({
        studentId: item.studentId,
        decision: item.decision,
        targetClassId: targetClassId.toHexString(),
        graduated: false,
      });
    } catch (err) {
      failed.push({
        index: i,
        studentId: item.studentId,
        code: err instanceof AppError ? err.code : "INTERNAL_ERROR",
        message: err instanceof Error ? err.message : "Gagal memproses promosi siswa.",
      });
    }
  }

  await auditLogs.insertOne({
    userId: actorUserId,
    action: "promotion.batch",
    target: `academicYear:${sourceYearId.toHexString()}`,
    createdAt: now,
  });

  return {
    processed,
    failed,
    summary: {
      total: input.items.length,
      processedCount: processed.length,
      failedCount: failed.length,
    },
  };
}
