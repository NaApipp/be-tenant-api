import { Db } from "mongodb";
import { getTenantCollections } from "./collections";

/**
 * Membuat seluruh index Phase 1 secara idempotent pada database tenant.
 */
export async function ensureTenantIndexes(db: Db): Promise<void> {
  const c = getTenantCollections(db);

  await Promise.all([
    // users
    c.users.createIndex({ identifier: 1 }, { unique: true, name: "uniq_users_identifier" }),
    c.users.createIndex(
      { email: 1 },
      {
        unique: true,
        partialFilterExpression: { email: { $type: "string" } },
        name: "uniq_users_email_partial",
      }
    ),

    // auth_tokens (TTL otomatis menghapus dokumen setelah expiresAt terlewati)
    c.authTokens.createIndex({ tokenHash: 1 }, { unique: true, name: "uniq_auth_tokens_hash" }),
    c.authTokens.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: "ttl_auth_tokens_expiresAt" }
    ),
    c.authTokens.createIndex({ userId: 1, type: 1 }, { name: "idx_auth_tokens_userId_type" }),

    // students
    c.students.createIndex({ nisn: 1 }, { unique: true, name: "uniq_students_nisn" }),
    c.students.createIndex({ userId: 1 }, { unique: true, name: "uniq_students_userId" }),
    c.students.createIndex(
      { "graduation.status": 1, "graduation.academicYearId": 1, "graduation.graduationYear": 1 },
      { name: "idx_students_graduation_year" }
    ),
    c.students.createIndex(
      { "graduation.certificateNumber": 1 },
      {
        unique: true,
        partialFilterExpression: { "graduation.certificateNumber": { $type: "string" } },
        name: "uniq_students_graduation_cert_partial",
      }
    ),
    c.students.createIndex(
      { "graduation.sklNumber": 1 },
      {
        unique: true,
        partialFilterExpression: { "graduation.sklNumber": { $type: "string" } },
        name: "uniq_students_graduation_skl_partial",
      }
    ),

    // teachers
    c.teachers.createIndex({ userId: 1 }, { unique: true, name: "uniq_teachers_userId" }),
    c.teachers.createIndex(
      { nip: 1 },
      {
        unique: true,
        partialFilterExpression: { nip: { $type: "string" } },
        name: "uniq_teachers_nip_partial",
      }
    ),

    // academic_years (hanya satu dokumen isActive: true)
    c.academicYears.createIndex({ year: 1 }, { unique: true, name: "uniq_academic_years_year" }),
    c.academicYears.createIndex(
      { isActive: 1 },
      {
        unique: true,
        partialFilterExpression: { isActive: true },
        name: "uniq_academic_years_active_single",
      }
    ),

    // enrollments (satu siswa hanya boleh di satu kelas per tahun ajaran)
    c.enrollments.createIndex(
      { studentId: 1, academicYearId: 1 },
      { unique: true, name: "uniq_enrollments_student_year" }
    ),

    // subjects
    c.subjects.createIndex({ code: 1 }, { unique: true, name: "uniq_subjects_code" }),

    // schedules (mempercepat pengecekan bentrok & filter jadwal)
    c.schedules.createIndex(
      { academicYearId: 1, semester: 1, day: 1, classId: 1, startTime: 1, endTime: 1 },
      { name: "idx_schedules_class_slot" }
    ),
    c.schedules.createIndex(
      { academicYearId: 1, semester: 1, day: 1, teacherId: 1, startTime: 1, endTime: 1 },
      { name: "idx_schedules_teacher_slot" }
    ),
    c.schedules.createIndex(
      { academicYearId: 1, semester: 1, day: 1, roomId: 1, startTime: 1, endTime: 1 },
      {
        partialFilterExpression: { roomId: { $exists: true } },
        name: "idx_schedules_room_slot",
      }
    ),

    // rooms
    c.rooms.createIndex({ name: 1 }, { unique: true, name: "uniq_rooms_name" }),

    // student_mutations
    c.studentMutations.createIndex(
      { studentId: 1, mutationDate: -1 },
      { name: "idx_student_mutations_student_date" }
    ),

    // expenses
    c.expenses.createIndex(
      { expenseDate: -1, category: 1 },
      { name: "idx_expenses_date_category" }
    ),

    // attendances (unik: satu siswa satu absensi per tanggal)
    c.attendances.createIndex(
      { studentId: 1, date: 1 },
      { unique: true, name: "uniq_attendances_student_date" }
    ),
    c.attendances.createIndex(
      { classId: 1, date: 1 },
      { name: "idx_attendances_class_date" }
    ),

    // grades
    c.grades.createIndex(
      { studentId: 1, academicYearId: 1, semester: 1, subjectId: 1 },
      { name: "idx_grades_student_term_subject" }
    ),
    c.grades.createIndex(
      { subjectId: 1, academicYearId: 1, semester: 1 },
      { name: "idx_grades_subject_term" }
    ),

    // journals (unik: satu jadwal satu jurnal per tanggal)
    c.journals.createIndex(
      { scheduleId: 1, date: 1 },
      { unique: true, name: "uniq_journals_schedule_date" }
    ),
    c.journals.createIndex(
      { teacherId: 1, date: -1 },
      { name: "idx_journals_teacher_date" }
    ),

    // announcements
    c.announcements.createIndex(
      { targetRoles: 1, publishedAt: -1 },
      { name: "idx_announcements_target_published" }
    ),
    c.announcements.createIndex(
      { targetClassIds: 1, publishedAt: -1 },
      { name: "idx_announcements_targetClasses_published" }
    ),
    c.announcements.createIndex(
      { createdBy: 1, publishedAt: -1 },
      { name: "idx_announcements_createdBy_published" }
    ),
    c.announcements.createIndex(
      { publishedAt: -1 },
      { name: "idx_announcements_published" }
    ),

    // audit_logs
    c.auditLogs.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_audit_logs_user_date" }),

    // report_card_submissions
    c.reportCardSubmissions.createIndex(
      { academicYearId: 1, semester: 1, classId: 1, subjectId: 1 },
      { unique: true, name: "uniq_report_card_submissions_term_class_subject" }
    ),
    c.reportCardSubmissions.createIndex(
      { classId: 1, academicYearId: 1, semester: 1, status: 1 },
      { name: "idx_report_card_submissions_class_term_status" }
    ),

    // report_cards
    c.reportCards.createIndex(
      { studentId: 1, academicYearId: 1, semester: 1 },
      { unique: true, name: "uniq_report_cards_student_term" }
    ),
    c.reportCards.createIndex(
      { classId: 1, academicYearId: 1, semester: 1, status: 1 },
      { name: "idx_report_cards_class_term_status" }
    ),
    c.reportCards.createIndex(
      { status: 1, updatedAt: -1 },
      { name: "idx_report_cards_status_updated" }
    ),

    // notifications
    c.notifications.createIndex(
      { recipientUserId: 1, isRead: 1, createdAt: -1 },
      { name: "idx_notifications_recipient_read_created" }
    ),
  ]);
}
