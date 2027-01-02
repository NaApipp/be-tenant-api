export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "API Tenant SIMS Documentation",
    version: "1.0.0",
    description:
      "Dokumentasi OpenAPI 3.0.3 untuk **Multi-Tenant School Platform (SIMS)** (`/api/v1/{schoolSlug}`).\n\n" +
      "### Konvensi Umum\n" +
      "- **Multi-Tenant:** `{schoolSlug}` menentukan sekolah aktif (`status: \"paid\"`) dan database tenant-nya.\n" +
      "- **Autentikasi:** Gunakan header `Authorization: Bearer <accessToken>` dari `/api/v1/{schoolSlug}/auth/login`. " +
      "`schoolId` di dalam JWT wajib cocok dengan `{schoolSlug}` (jika tidak → `403 TENANT_MISMATCH`).\n" +
      "- **Role:** `admin`, `principal`, `teacher`, `student`.\n" +
      "- **Timezone & Format:** `Asia/Jakarta`, tanggal `YYYY-MM-DD`, jam `HH:mm`, password/tanggal lahir `ddmmyy` (6 digit).",
  },
  servers: [
    {
      url: "/",
      description: "Host aktif saat ini (otomatis mengikuti lokal / Vercel)",
    },
    {
      url: "http://localhost:3000",
      description: "Server pengembangan lokal",
    },
  ],
  tags: [
    { name: "Health", description: "Pengecekan status layanan API" },
    { name: "Auth", description: "Autentikasi tenant, refresh token, logout, dan ganti password awal" },
    { name: "Academic Years", description: "Manajemen tahun ajaran & semester aktif (admin)" },
    { name: "Subjects", description: "Manajemen mata pelajaran (admin)" },
    { name: "Teachers", description: "Manajemen data guru & akun guru (admin)" },
    { name: "Students", description: "Manajemen data siswa & akun siswa (admin)" },
    { name: "Classes", description: "Manajemen kelas, wali kelas, dan enrollment siswa (admin)" },
    { name: "Accounts", description: "Manajemen akun user tenant (admin)" },
    { name: "Invoices", description: "Daftar dan detail invois sekolah dari DB admin (admin, read-only)" },
    { name: "Schedules", description: "Manajemen & daftar jadwal pelajaran (termasuk room/roomId & bulk)" },
    { name: "Schedule Settings", description: "Konfigurasi hari aktif & slot jam pelajaran/istirahat" },
    { name: "Rooms", description: "Master ruang kelas, lab, aula, dan lapangan" },
    { name: "Attendances", description: "Absensi harian siswa per kelas & ekspor XLSX/CSV" },
    { name: "Grades", description: "Nilai siswa (tugas, UTS, UAS)" },
    { name: "Report Cards", description: "E-Rapor (submit guru mapel, validasi wali kelas, teruskan ke TU, cetak, dan akses siswa)" },
    { name: "Journals", description: "Jurnal mengajar guru" },
    { name: "Announcements", description: "Pengumuman sekolah berbasis target role" },
    { name: "Principal", description: "Ringkasan dashboard kepala sekolah" },
    { name: "Student Portal", description: "Portal agregat siswa (self-service)" },
    { name: "Alumni", description: "Arsip kelulusan, nomor ijazah/SKL, dan cetak dokumen alumni" },
    { name: "Promotions", description: "Eksekusi kenaikan kelas & kelulusan massal" },
    { name: "Student Mutations", description: "Arsip mutasi siswa masuk, keluar, dan pindah kelas" },
    { name: "Expenses", description: "Pencatatan pengeluaran operasional internal sekolah" },
    { name: "School Profile", description: "Manajemen foto profil, logo sekolah (logo_sekolah), visi, dan misi sekolah (super_service)" },
    { name: "Notifications", description: "Notifikasi in-app untuk user sekolah (termasuk notifikasi wali kelas)" },
    { name: "Super Service Auth", description: "Autentikasi akun super_service lintas tenant (/api/v1/super-service/auth)" },
    { name: "Public", description: "Endpoint publik tanpa autentikasi" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Access token JWT dari endpoint `/api/v1/{schoolSlug}/auth/login`",
      },
    },
    parameters: {
      SchoolSlug: {
        name: "schoolSlug",
        in: "path",
        required: true,
        description: "Slug atau nama sekolah aktif (contoh: `sma-testing`)",
        schema: { type: "string", example: "sma-testing" },
      },
      ResourceId: {
        name: "id",
        in: "path",
        required: true,
        description: "MongoDB ObjectId 24 karakter hex",
        schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "6b2e5bc6507a1a9b1bfe4fa9" },
      },
      PageQuery: {
        name: "page",
        in: "query",
        required: false,
        schema: { type: "integer", minimum: 1, default: 1 },
      },
      LimitQuery: {
        name: "limit",
        in: "query",
        required: false,
        schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      },
    },
    schemas: {
      MetaPagination: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 100 },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string", example: "Validasi input gagal." },
            },
          },
        },
      },
      DeleteResult: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              deleted: { type: "boolean", example: true },
            },
          },
        },
      },
      UserSummary: {
        type: "object",
        properties: {
          id: { type: "string" },
          identifier: { type: "string", example: "admin_testing" },
          email: { type: "string", nullable: true, example: "admin.testing@sma-testing.sch.id" },
          role: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
          status: { type: "string", enum: ["active", "inactive"] },
          mustSetPassword: { type: "boolean" },
          hasSecurityPin: { type: "boolean" },
          schoolId: { type: "string" },
          schoolName: { type: "string", example: "SMA TESTING" },
          profile: {
            type: "object",
            properties: {
              name: { type: "string", example: "Admin Sekolah" },
              isHomeroomTeacher: { type: "boolean", description: "Khusus role teacher pada GET /auth/me" },
              homeroomClass: {
                type: "object",
                nullable: true,
                description: "Khusus role teacher pada GET /auth/me (kelas wali pada tahun ajaran aktif)",
                properties: {
                  id: { type: "string" },
                  name: { type: "string", example: "X IPA 1" },
                  grade: { type: "string", example: "10" },
                  major: { type: "string", nullable: true, example: "IPA" },
                  academicYearId: { type: "string" },
                  academicYear: { type: "string", example: "2025/2026" },
                  activeSemester: { type: "string", enum: ["ganjil", "genap"] },
                },
              },
            },
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["identifier", "password"],
        properties: {
          identifier: { type: "string", example: "admin_testing" },
          password: { type: "string", pattern: "^\\d{6}$", example: "010190" },
        },
      },
      RefreshRequest: {
        type: "object",
        required: ["refreshToken"],
        properties: {
          refreshToken: { type: "string" },
        },
      },
      FirstLoginChangeRequest: {
        type: "object",
        required: ["currentPassword", "newPassword"],
        properties: {
          currentPassword: { type: "string", pattern: "^\\d{6}$", example: "150590" },
          newPassword: { type: "string", pattern: "^\\d{6}$", example: "150591" },
        },
      },
      SetSecurityPinRequest: {
        type: "object",
        required: ["currentPassword", "securityPin"],
        properties: {
          currentPassword: { type: "string", pattern: "^\\d{6}$", example: "150590" },
          securityPin: { type: "string", minLength: 4, maxLength: 32, example: "482910" },
        },
      },
      ForgotPasswordRequest: {
        type: "object",
        required: ["identifier", "securityPin", "newPassword"],
        properties: {
          identifier: { type: "string", example: "admin_testing" },
          securityPin: { type: "string", minLength: 4, maxLength: 32, example: "482910" },
          newPassword: { type: "string", pattern: "^\\d{6}$", example: "150591" },
        },
      },
      CreateAcademicYearRequest: {
        type: "object",
        required: ["year"],
        properties: {
          year: { type: "string", pattern: "^\\d{4}/\\d{4}$", example: "2026/2027" },
          activeSemester: { type: "string", enum: ["ganjil", "genap"], default: "ganjil" },
          isActive: { type: "boolean", default: false },
        },
      },
      UpdateAcademicYearRequest: {
        type: "object",
        properties: {
          year: { type: "string", pattern: "^\\d{4}/\\d{4}$", example: "2026/2027" },
          activeSemester: { type: "string", enum: ["ganjil", "genap"] },
          isActive: { type: "boolean" },
        },
      },
      CreateSubjectRequest: {
        type: "object",
        required: ["code", "name"],
        properties: {
          code: { type: "string", example: "MTK01" },
          name: { type: "string", example: "Matematika" },
        },
      },
      UpdateSubjectRequest: {
        type: "object",
        properties: {
          code: { type: "string" },
          name: { type: "string" },
        },
      },
      CreateTeacherRequest: {
        type: "object",
        required: ["name", "tanggal_lahir"],
        description: "Wajib menyertakan minimal `nip` atau `email` untuk login.",
        properties: {
          nip: { type: "string", example: "199001012020011001" },
          email: { type: "string", format: "email", example: "guru@sekolah.sch.id" },
          name: { type: "string", example: "Budi Santoso" },
          subjectIds: { type: "array", items: { type: "string" }, default: [] },
          tanggal_lahir: { type: "string", pattern: "^\\d{6}$", example: "150590" },
        },
      },
      UpdateTeacherRequest: {
        type: "object",
        properties: {
          nip: { type: "string", nullable: true },
          email: { type: "string", format: "email", nullable: true },
          name: { type: "string" },
          subjectIds: { type: "array", items: { type: "string" } },
          tanggal_lahir: { type: "string", pattern: "^\\d{6}$" },
        },
      },
      CreateStudentRequest: {
        type: "object",
        required: ["nisn", "name", "gender", "tanggal_lahir"],
        properties: {
          nisn: { type: "string", example: "9900112201" },
          name: { type: "string", example: "Andi Pratama" },
          gender: { type: "string", enum: ["L", "P"] },
          status: { type: "string", enum: ["active", "inactive"], default: "active" },
          tanggal_lahir: { type: "string", pattern: "^\\d{6}$", example: "101008" },
          birthPlace: { type: "string", example: "Jakarta" },
          religion: { type: "string", example: "Islam" },
          childOrder: { type: "integer", minimum: 1, maximum: 30, example: 1 },
          familyStatus: { type: "string", example: "Anak Kandung" },
          address: { type: "string", example: "Jl. Merdeka No. 10" },
          phone: { type: "string", example: "081234567890" },
          admission: {
            type: "object",
            properties: {
              className: { type: "string", example: "X IPA 1" },
              acceptedDate: { type: "string", example: "2026-07-15" },
              semester: { type: "string", enum: ["ganjil", "genap"] },
            },
          },
          previousEducation: {
            type: "object",
            properties: {
              schoolName: { type: "string", example: "SMPN 1 Jakarta" },
              schoolAddress: { type: "string", example: "Jl. Pendidikan No. 1" },
              certificateYear: { type: "string", example: "2026" },
              certificateNumber: { type: "string", example: "DN-01/SMP/00123" },
              skhunYear: { type: "string", example: "2026" },
              skhunNumber: { type: "string", example: "SKHUN-00123" },
            },
          },
          parents: {
            type: "object",
            properties: {
              fatherName: { type: "string", example: "Ahmad Santoso" },
              motherName: { type: "string", example: "Siti Aminah" },
              address: { type: "string", example: "Jl. Merdeka No. 10" },
              phone: { type: "string", example: "081298765432" },
              fatherOccupation: { type: "string", example: "Wiraswasta" },
              motherOccupation: { type: "string", example: "Ibu Rumah Tangga" },
            },
          },
          guardian: {
            type: "object",
            properties: {
              name: { type: "string" },
              address: { type: "string" },
              phone: { type: "string" },
              occupation: { type: "string" },
            },
          },
        },
      },
      UpdateStudentRequest: {
        type: "object",
        properties: {
          nisn: { type: "string" },
          name: { type: "string" },
          gender: { type: "string", enum: ["L", "P"] },
          status: { type: "string", enum: ["active", "inactive"] },
          tanggal_lahir: { type: "string", pattern: "^\\d{6}$" },
          birthPlace: { type: "string" },
          religion: { type: "string" },
          childOrder: { type: "integer", minimum: 1, maximum: 30 },
          familyStatus: { type: "string" },
          address: { type: "string" },
          phone: { type: "string" },
          admission: {
            type: "object",
            properties: {
              className: { type: "string" },
              acceptedDate: { type: "string" },
              semester: { type: "string", enum: ["ganjil", "genap"] },
            },
          },
          previousEducation: {
            type: "object",
            properties: {
              schoolName: { type: "string" },
              schoolAddress: { type: "string" },
              certificateYear: { type: "string" },
              certificateNumber: { type: "string" },
              skhunYear: { type: "string" },
              skhunNumber: { type: "string" },
            },
          },
          parents: {
            type: "object",
            properties: {
              fatherName: { type: "string" },
              motherName: { type: "string" },
              address: { type: "string" },
              phone: { type: "string" },
              fatherOccupation: { type: "string" },
              motherOccupation: { type: "string" },
            },
          },
          guardian: {
            type: "object",
            properties: {
              name: { type: "string" },
              address: { type: "string" },
              phone: { type: "string" },
              occupation: { type: "string" },
            },
          },
        },
      },
      CreateClassRequest: {
        type: "object",
        required: ["name", "grade", "academicYearId"],
        properties: {
          name: { type: "string", example: "X IPA 1" },
          grade: { type: "string", example: "10" },
          major: { type: "string", example: "IPA" },
          academicYearId: { type: "string" },
          homeroomTeacherId: { type: "string", nullable: true },
        },
      },
      UpdateClassRequest: {
        type: "object",
        properties: {
          name: { type: "string" },
          grade: { type: "string" },
          major: { type: "string", nullable: true },
          academicYearId: { type: "string" },
        },
      },
      SetHomeroomRequest: {
        type: "object",
        required: ["homeroomTeacherId"],
        properties: {
          homeroomTeacherId: { type: "string", nullable: true },
        },
      },
      AddClassStudentsRequest: {
        type: "object",
        required: ["studentIds"],
        properties: {
          studentIds: { type: "array", minItems: 1, maxItems: 100, items: { type: "string" } },
        },
      },
      UpdateAccountRequest: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: 150 },
          status: { type: "string", enum: ["active", "inactive"] },
          role: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
          email: { type: "string", format: "email", nullable: true },
          password: { type: "string", pattern: "^\\d{6}$" },
          mustSetPassword: { type: "boolean" },
        },
      },
      CreateTuAdminRequest: {
        type: "object",
        required: ["identifier", "name", "password"],
        properties: {
          identifier: { type: "string", minLength: 3, maxLength: 100, example: "tu_sma_testing" },
          name: { type: "string", minLength: 1, maxLength: 150, example: "Admin TU SMA Testing" },
          email: { type: "string", format: "email", maxLength: 150, example: "tu@smatesting.sch.id" },
          password: { type: "string", pattern: "^\\d{6}$", example: "150590" },
          mustSetPassword: { type: "boolean", default: true, example: true },
        },
      },
      CreateTuAdminRequest: {
        type: "object",
        required: ["identifier", "name", "password"],
        properties: {
          identifier: { type: "string", minLength: 3, maxLength: 100, example: "tu_sma_testing" },
          name: { type: "string", minLength: 1, maxLength: 150, example: "Admin TU SMA Testing" },
          email: { type: "string", format: "email", maxLength: 150, example: "tu@smatesting.sch.id" },
          password: { type: "string", pattern: "^\\d{6}$", example: "150590" },
          mustSetPassword: { type: "boolean", default: true, example: true },
        },
      },
      BulkAccountsRequest: {
        type: "object",
        required: ["ids", "action"],
        properties: {
          ids: { type: "array", minItems: 1, maxItems: 100, items: { type: "string" } },
          action: { type: "string", enum: ["activate", "deactivate", "revoke_tokens"] },
        },
      },
      ResetAccountPasswordRequest: {
        type: "object",
        properties: {
          newPassword: { type: "string", pattern: "^\\d{6}$", example: "150590" },
          mustSetPassword: { type: "boolean", default: true, example: true },
        },
      },
      CreateScheduleRequest: {
        type: "object",
        required: [
          "academicYearId",
          "semester",
          "classId",
          "subjectId",
          "teacherId",
          "day",
          "startTime",
          "endTime",
        ],
        properties: {
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          classId: { type: "string" },
          subjectId: { type: "string" },
          teacherId: { type: "string" },
          day: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] },
          startTime: { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$", example: "07:30" },
          endTime: { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$", example: "09:00" },
        },
      },
      UpdateScheduleRequest: {
        type: "object",
        properties: {
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          classId: { type: "string" },
          subjectId: { type: "string" },
          teacherId: { type: "string" },
          day: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] },
          startTime: { type: "string", example: "07:30" },
          endTime: { type: "string", example: "09:30" },
        },
      },
      BulkUpsertAttendanceRequest: {
        type: "object",
        required: ["classId", "date", "records"],
        properties: {
          classId: { type: "string" },
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", example: "2026-12-25" },
          records: {
            type: "array",
            minItems: 1,
            maxItems: 200,
            items: {
              type: "object",
              required: ["studentId", "status"],
              properties: {
                studentId: { type: "string" },
                status: { type: "string", enum: ["hadir", "izin", "sakit", "alpa"] },
              },
            },
          },
        },
      },
      UpdateAttendanceRequest: {
        type: "object",
        required: ["status"],
        properties: {
          status: { type: "string", enum: ["hadir", "izin", "sakit", "alpa"] },
        },
      },
      CreateGradeRequest: {
        type: "object",
        required: ["studentId", "subjectId", "academicYearId", "semester", "type", "score"],
        properties: {
          studentId: { type: "string" },
          subjectId: { type: "string" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          type: { type: "string", enum: ["tugas", "uts", "uas"] },
          score: { type: "number", minimum: 0, maximum: 100, example: 88 },
        },
      },
      UpdateGradeRequest: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["tugas", "uts", "uas"] },
          score: { type: "number", minimum: 0, maximum: 100 },
        },
      },
      SubmitReportCardSubjectRequest: {
        type: "object",
        required: ["classId", "subjectId"],
        properties: {
          classId: { type: "string" },
          subjectId: { type: "string" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          weights: {
            type: "object",
            required: ["tugas", "uts", "uas"],
            properties: {
              tugas: { type: "number", minimum: 0, maximum: 1, example: 0.3 },
              uts: { type: "number", minimum: 0, maximum: 1, example: 0.35 },
              uas: { type: "number", minimum: 0, maximum: 1, example: 0.35 },
            },
          },
          descriptions: {
            type: "array",
            items: {
              type: "object",
              required: ["studentId", "description"],
              properties: {
                studentId: { type: "string" },
                description: { type: "string", maxLength: 500 },
              },
            },
          },
        },
      },
      HomeroomValidateReportCardRequest: {
        type: "object",
        required: ["classId"],
        properties: {
          classId: { type: "string" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          studentNotes: {
            type: "array",
            items: {
              type: "object",
              required: ["studentId"],
              properties: {
                studentId: { type: "string" },
                homeroomNotes: { type: "string", maxLength: 1000 },
                promotionDecision: {
                  type: "string",
                  enum: ["naik_kelas", "tinggal_kelas", "lulus", "tidak_lulus"],
                },
                promotedToGrade: {
                  type: "string",
                  maxLength: 20,
                  description:
                    "Opsional override tingkat kelas tujuan saat promotionDecision = 'naik_kelas' (misal 'XI' atau '11'). Jika tidak diisi, dihitung otomatis +1 dari class.grade.",
                  example: "XI",
                },
              },
            },
          },
        },
      },
      HomeroomForwardReportCardRequest: {
        type: "object",
        required: ["classId"],
        properties: {
          classId: { type: "string" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
        },
      },
      PrintClassReportCardsRequest: {
        type: "object",
        properties: {
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          endorsementPlace: { type: "string" },
          endorsementDate: { type: "string" },
          principalTitle: { type: "string" },
          principalName: { type: "string" },
          principalNip: { type: "string" },
          principalSignature: { type: "string" },
        },
      },
      ReportCardSettingsRequest: {
        type: "object",
        properties: {
          raporMode: { type: "string", enum: ["semester", "promotion"] },
          endorsementPlace: { type: "string" },
          endorsementDate: { type: "string" },
          principalTitle: { type: "string" },
          principalName: { type: "string" },
          principalNip: { type: "string" },
          principalSignature: { type: "string" },
        },
      },
      CreateJournalRequest: {
        type: "object",
        required: ["scheduleId", "date", "topic"],
        properties: {
          scheduleId: { type: "string" },
          date: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$", example: "2026-12-25" },
          topic: { type: "string", example: "Aljabar Linear" },
          notes: { type: "string", example: "Latihan soal halaman 10-12." },
        },
      },
      UpdateJournalRequest: {
        type: "object",
        properties: {
          topic: { type: "string" },
          notes: { type: "string", nullable: true },
        },
      },
      CreateAnnouncementRequest: {
        type: "object",
        required: ["title", "content"],
        properties: {
          title: { type: "string", example: "Pengumuman Kelas" },
          content: { type: "string", example: "Besok membawa buku praktikum." },
          targetRoles: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
            description: "Opsional jika targetClassIds diisi (default ['student']). Untuk teacher hanya boleh ['student'].",
          },
          targetClassIds: {
            type: "array",
            maxItems: 100,
            items: { type: "string", example: "6b2e5bc6507a1a9b1bfe4faa" },
            description: "Wajib untuk teacher (hanya kelas yang diwalikan atau diampu). Opsional untuk admin/principal.",
          },
          publishedAt: { type: "string", format: "date-time", example: "2026-12-25T08:00:00+07:00" },
        },
      },
      UpdateAnnouncementRequest: {
        type: "object",
        properties: {
          title: { type: "string" },
          content: { type: "string" },
          targetRoles: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
          },
          targetClassIds: {
            type: "array",
            nullable: true,
            maxItems: 100,
            items: { type: "string" },
          },
          publishedAt: { type: "string", format: "date-time" },
        },
      },
      AcademicYearDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc6507a1a9b1bfe4fa9" },
          year: { type: "string", example: "2026/2027" },
          activeSemester: { type: "string", enum: ["ganjil", "genap"], example: "ganjil" },
          isActive: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      SubjectDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc7507a1a9b1bfe4fb0" },
          code: { type: "string", example: "MTK01" },
          name: { type: "string", example: "Matematika" },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      TeacherDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc7507a1a9b1bfe4fb6" },
          userId: { type: "string", example: "6b2e5bc7507a1a9b1bfe4fb5" },
          nip: { type: "string", nullable: true, example: "199001012020011001" },
          email: { type: "string", nullable: true, example: "guru@sekolah.sch.id" },
          identifier: { type: "string", nullable: true, example: "199001012020011001" },
          status: { type: "string", nullable: true, enum: ["active", "inactive"], example: "active" },
          name: { type: "string", example: "Budi Santoso" },
          subjectIds: { type: "array", items: { type: "string" } },
          tanggal_lahir: { type: "string", example: "150590" },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      StudentDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbe" },
          userId: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbd" },
          nisn: { type: "string", example: "9900112201" },
          name: { type: "string", example: "Andi Pratama" },
          gender: { type: "string", enum: ["L", "P"], example: "L" },
          status: { type: "string", enum: ["active", "inactive"], example: "active" },
          tanggal_lahir: { type: "string", example: "101008" },
          birthPlace: { type: "string", nullable: true, example: "Jakarta" },
          religion: { type: "string", nullable: true, example: "Islam" },
          childOrder: { type: "integer", nullable: true, example: 1 },
          familyStatus: { type: "string", nullable: true, example: "Anak Kandung" },
          address: { type: "string", nullable: true, example: "Jl. Merdeka No. 10" },
          phone: { type: "string", nullable: true, example: "081234567890" },
          admission: { type: "object", nullable: true },
          previousEducation: { type: "object", nullable: true },
          parents: { type: "object", nullable: true },
          guardian: { type: "object", nullable: true },
          pasFoto: {
            type: "string",
            nullable: true,
            description: "Data URL base64 pas foto siswa",
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      BulkImportResultDto: {
        type: "object",
        properties: {
          totalRows: { type: "integer", example: 2 },
          successCount: { type: "integer", example: 1 },
          failedCount: { type: "integer", example: 1 },
          inserted: { type: "array", items: { type: "object" } },
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                row: { type: "integer", example: 3 },
                identifier: { type: "string", nullable: true, example: "9900112202" },
                message: { type: "string", example: "Data sudah terdaftar." },
              },
            },
          },
        },
      },
      ClassDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fc5" },
          name: { type: "string", example: "X IPA 1" },
          grade: { type: "string", example: "10" },
          major: { type: "string", nullable: true, example: "IPA" },
          academicYearId: { type: "string", example: "6b2e5bc6507a1a9b1bfe4fa9" },
          homeroomTeacherId: { type: "string", nullable: true, example: "6b2e5bc7507a1a9b1bfe4fb6" },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      ClassStudentDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbe" },
          userId: { type: "string", description: "Disertakan untuk admin; dihilangkan untuk teacher", example: "6b2e5bc9507a1a9b1bfe4fbd" },
          nisn: { type: "string", example: "9900112201" },
          name: { type: "string", example: "Andi Pratama" },
          gender: { type: "string", enum: ["L", "P"], example: "L" },
          status: { type: "string", enum: ["active", "inactive"], example: "active" },
          tanggal_lahir: { type: "string", description: "Disertakan untuk admin; dihilangkan untuk teacher", example: "101008" },
        },
      },
      AccountDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbd" },
          identifier: { type: "string", example: "9900112201" },
          name: { type: "string", nullable: true, example: "Andi Pratama" },
          email: { type: "string", nullable: true, example: null },
          role: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
          status: { type: "string", enum: ["active", "inactive"] },
          mustSetPassword: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      InvoiceDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc9507a1a9b1bfe4ff0" },
          schoolId: { type: "string", example: "6b2d16687d43627f2158a4fe" },
          invoiceNumber: { type: "string", example: "INV-2026-001" },
          amount: { type: "number", example: 1500000 },
          status: { type: "string", example: "paid" },
        },
      },
      ScheduleDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bce507a1a9b1bfe4fda" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          classId: { type: "string" },
          subjectId: { type: "string" },
          teacherId: { type: "string" },
          day: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] },
          startTime: { type: "string", example: "07:30" },
          endTime: { type: "string", example: "09:30" },
          academicYear: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              year: { type: "string", example: "2026/2027" },
              activeSemester: { type: "string", enum: ["ganjil", "genap"] },
            },
          },
          class: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "X IPA 1" },
              grade: { type: "string", example: "10" },
              major: { type: "string", nullable: true, example: "IPA" },
            },
          },
          subject: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              code: { type: "string", example: "MTK01" },
              name: { type: "string", example: "Matematika" },
            },
          },
          teacher: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              nip: { type: "string", nullable: true },
              name: { type: "string", example: "Budi Santoso" },
            },
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      AttendanceDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bcff50e4545b932a3ad" },
          studentId: { type: "string" },
          classId: { type: "string" },
          date: { type: "string", example: "2026-12-25" },
          status: { type: "string", enum: ["hadir", "izin", "sakit", "alpa"] },
          recordedBy: { type: "string" },
          student: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, nisn: { type: "string" }, name: { type: "string" } },
          },
          class: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
          },
          recordedByUser: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, name: { type: "string", nullable: true }, identifier: { type: "string" }, role: { type: "string" } },
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      GradeDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bcf507a1a9b1bfe4fe1" },
          studentId: { type: "string" },
          subjectId: { type: "string" },
          academicYearId: { type: "string" },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          type: { type: "string", enum: ["tugas", "uts", "uas"] },
          score: { type: "number", example: 92 },
          student: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, nisn: { type: "string" }, name: { type: "string" } },
          },
          subject: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, code: { type: "string" }, name: { type: "string" } },
          },
          academicYear: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, year: { type: "string" }, activeSemester: { type: "string" } },
          },
          class: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
          },
          teacher: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, nip: { type: "string", nullable: true }, name: { type: "string" } },
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      ReportCardSettingsDto: {
        type: "object",
        properties: {
          raporMode: { type: "string", enum: ["semester", "promotion"], example: "semester" },
          assessmentDeadline: {
            type: "string",
            nullable: true,
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
            description: "Batas tanggal input nilai guru (YYYY-MM-DD).",
            example: "2026-12-30",
          },
          endorsementPlace: { type: "string", nullable: true, example: "Jakarta" },
          endorsementDate: { type: "string", nullable: true, example: "20 Desember 2026" },
          principalTitle: { type: "string", example: "Kepala Sekolah" },
          principalName: { type: "string", nullable: true, example: "Drs. H. Ahmad" },
          principalNip: { type: "string", nullable: true, example: "196801011995011001" },
          principalSignature: { type: "string", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      ReportCardDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bd2507a1a9b1bfe4ff2" },
          status: { type: "string", enum: ["validated", "forwarded_to_tu", "published"] },
          semester: { type: "string", enum: ["ganjil", "genap"] },
          averageScore: { type: "number", example: 87.65 },
          totalSubjects: { type: "integer", example: 1 },
          homeroomNotes: { type: "string", nullable: true },
          promotionDecision: {
            type: "string",
            enum: ["naik_kelas", "tinggal_kelas", "lulus", "tidak_lulus"],
            nullable: true,
          },
          promotedToGrade: {
            type: "string",
            nullable: true,
            description:
              "Tingkat kelas tujuan saat promotionDecision = 'naik_kelas' (dari override wali kelas atau otomatis +1 dari class.grade untuk angka '1'-'11' maupun Romawi 'I'-'XI'). Bernilai null jika bukan 'naik_kelas', atau jika class.grade sudah '12'/'XII' tanpa override.",
            example: "XI",
          },
          printCount: { type: "integer", example: 0 },
          school: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string", example: "SMA TESTING" },
              schoolName: { type: "string", example: "SMA TESTING" },
              npsn: {
                type: "string",
                nullable: true,
                pattern: "^\\d{8}$",
                description: "Nomor Pokok Satuan Pendidikan / Sekolah Nasional (8 digit angka).",
                example: "20101234",
              },
              logoGaruda: {
                type: "string",
                description: "URL / Base64 Data URL logo Garuda Pancasila (fallback aset default backend).",
              },
              logoTutWuriHandayani: {
                type: "string",
                description: "URL / Base64 Data URL logo Tut Wuri Handayani (fallback aset default backend).",
              },
              nomenklaturKementerian: {
                type: "string",
                description: "Teks nomenklatur kementerian di bawah lambang Garuda.",
                example: "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
              },
            },
          },
          administration: { $ref: "#/components/schemas/ReportCardSettingsDto" },
          academicYear: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, year: { type: "string" }, activeSemester: { type: "string" } },
          },
          class: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
          },
          homeroomTeacher: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, nip: { type: "string", nullable: true }, name: { type: "string" } },
          },
          student: { $ref: "#/components/schemas/StudentDto" },
          subjects: {
            type: "array",
            items: {
              type: "object",
              properties: {
                subjectId: { type: "string" },
                subjectCode: { type: "string" },
                subjectName: { type: "string" },
                teacherId: { type: "string" },
                teacherName: { type: "string" },
                tugasScore: { type: "number", nullable: true },
                utsScore: { type: "number", nullable: true },
                uasScore: { type: "number", nullable: true },
                finalScore: { type: "number" },
                predicate: { type: "string", example: "B" },
                description: { type: "string", nullable: true },
              },
            },
          },
          attendanceSummary: {
            type: "object",
            properties: {
              hadir: { type: "integer", example: 20 },
              izin: { type: "integer", example: 1 },
              sakit: { type: "integer", example: 0 },
              alpa: { type: "integer", example: 0 },
              total: { type: "integer", example: 21 },
            },
          },
          workflow: {
            type: "object",
            properties: {
              validatedAt: { type: "string", format: "date-time", nullable: true },
              forwardedAt: { type: "string", format: "date-time", nullable: true },
              printedAt: { type: "string", format: "date-time", nullable: true },
              publishedAt: { type: "string", format: "date-time", nullable: true },
            },
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      JournalDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bd0507a1a9b1bfe4fe7" },
          teacherId: { type: "string" },
          scheduleId: { type: "string" },
          date: { type: "string", example: "2026-12-25" },
          topic: { type: "string", example: "Aljabar Linear" },
          notes: { type: "string", nullable: true, example: "Latihan soal halaman 10-12." },
          teacher: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, nip: { type: "string", nullable: true }, name: { type: "string" } },
          },
          schedule: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              day: { type: "string" },
              startTime: { type: "string" },
              endTime: { type: "string" },
              semester: { type: "string" },
            },
          },
          class: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
          },
          subject: {
            type: "object",
            nullable: true,
            properties: { id: { type: "string" }, code: { type: "string" }, name: { type: "string" } },
          },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      AnnouncementDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bd3507a1a9b1bfe4ff5" },
          title: { type: "string", example: "Info Libur Semester" },
          content: { type: "string", example: "Kegiatan belajar mengajar libur mulai..." },
          targetRoles: {
            type: "array",
            items: { type: "string", enum: ["admin", "principal", "teacher", "student"] },
          },
          targetClassIds: {
            type: "array",
            items: { type: "string" },
          },
          targetClasses: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string", nullable: true },
                grade: { type: "string", nullable: true },
                major: { type: "string", nullable: true },
              },
            },
          },
          createdBy: { type: "string" },
          publishedAt: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time", nullable: true },
          updatedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      AnnouncementTargetClassDto: {
        type: "object",
        properties: {
          id: { type: "string", example: "6b2e5bc6507a1a9b1bfe4faa" },
          name: { type: "string", example: "X IPA 1" },
          grade: { type: "string", example: "10" },
          major: { type: "string", nullable: true, example: "IPA" },
          isHomeroom: { type: "boolean", example: true },
          isTaught: { type: "boolean", example: true },
        },
      },
      AnnouncementTargetsResponseDto: {
        type: "object",
        properties: {
          academicYear: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              year: { type: "string", example: "2026/2027" },
              activeSemester: { type: "string", enum: ["ganjil", "genap"] },
            },
          },
          homeroomClass: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              grade: { type: "string" },
              major: { type: "string", nullable: true },
            },
          },
          taughtClasses: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                grade: { type: "string" },
                major: { type: "string", nullable: true },
              },
            },
          },
          allowedClasses: {
            type: "array",
            items: { $ref: "#/components/schemas/AnnouncementTargetClassDto" },
          },
        },
      },
      AlumniGraduationDto: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["graduated"], example: "graduated" },
          academicYearId: { type: "string" },
          academicYear: { type: "string", example: "2026/2027" },
          graduationYear: { type: "string", example: "2027" },
          graduationDate: { type: "string", example: "2027-05-05" },
          classId: { type: "string" },
          className: { type: "string", example: "XII IPA 1" },
          major: { type: "string", nullable: true, example: "IPA" },
          certificateNumber: { type: "string", nullable: true, example: "DN-01/D-SMA/2027/00123" },
          sklNumber: { type: "string", nullable: true, example: "421.3/045/SKL/2027" },
          notes: { type: "string", nullable: true },
          graduatedAt: { type: "string", format: "date-time" },
        },
      },
      AlumniItemDto: {
        type: "object",
        properties: {
          studentId: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbe" },
          nisn: { type: "string", example: "9900112201" },
          name: { type: "string", example: "Andi Pratama" },
          gender: { type: "string", enum: ["L", "P"] },
          birthPlace: { type: "string", nullable: true, example: "Jakarta" },
          tanggal_lahir: { type: "string", example: "101008" },
          graduation: { $ref: "#/components/schemas/AlumniGraduationDto" },
        },
      },
      AlumniDetailDto: {
        type: "object",
        properties: {
          studentId: { type: "string" },
          nisn: { type: "string" },
          name: { type: "string" },
          gender: { type: "string", enum: ["L", "P"] },
          birthPlace: { type: "string", nullable: true },
          tanggal_lahir: { type: "string" },
          graduation: { $ref: "#/components/schemas/AlumniGraduationDto" },
          parents: { type: "object", nullable: true },
          guardian: { type: "object", nullable: true },
        },
      },
      AlumniCertificateDto: {
        type: "object",
        description: "Payload JSON siap cetak untuk SKL (Surat Keterangan Lulus) atau Ijazah alumni beserta biodata dan pengesahan kepala sekolah.",
        properties: {
          type: {
            type: "string",
            enum: ["skl", "ijazah"],
            description: "Jenis dokumen yang dicetak.",
            example: "skl",
          },
          school: {
            type: "object",
            description: "Informasi identitas sekolah tenant beserta atribut cetak dokumen nasional.",
            properties: {
              id: { type: "string", example: "6b2d16687d43627f2158a4fe" },
              name: { type: "string", example: "SMA TESTING NEW" },
              schoolName: { type: "string", example: "SMA TESTING NEW" },
              npsn: {
                type: "string",
                nullable: true,
                pattern: "^\\d{8}$",
                description: "Nomor Pokok Satuan Pendidikan / Sekolah Nasional (8 digit angka).",
                example: "20101234",
              },
              logoGaruda: {
                type: "string",
                description: "URL / Base64 Data URL logo Garuda Pancasila (fallback aset default backend).",
              },
              logoTutWuriHandayani: {
                type: "string",
                description: "URL / Base64 Data URL logo Tut Wuri Handayani (fallback aset default backend).",
              },
              nomenklaturKementerian: {
                type: "string",
                description: "Teks nomenklatur kementerian di bawah lambang Garuda.",
                example: "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
              },
            },
          },
          student: {
            type: "object",
            description: "Biodata alumni dan orang tua.",
            properties: {
              studentId: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fbe" },
              nisn: { type: "string", example: "9900112201" },
              name: { type: "string", example: "Andi Pratama" },
              gender: { type: "string", enum: ["L", "P"], example: "L" },
              birthPlace: { type: "string", nullable: true, example: "Jakarta" },
              tanggal_lahir: { type: "string", description: "Tanggal lahir siswa (format DDMMYY).", example: "101008" },
              parents: {
                type: "object",
                properties: {
                  fatherName: { type: "string", nullable: true, example: "Ahmad Santoso" },
                  motherName: { type: "string", nullable: true, example: "Siti Aminah" },
                },
              },
            },
          },
          graduation: {
            type: "object",
            description: "Metadata kelulusan, nomor dokumen legal, dan rata-rata nilai akhir dari e-rapor terakhir.",
            properties: {
              academicYear: { type: "string", example: "2026/2027" },
              graduationYear: { type: "string", example: "2027" },
              graduationDate: { type: "string", description: "Format YYYY-MM-DD.", example: "2027-05-05" },
              className: { type: "string", example: "XII IPA 1" },
              major: { type: "string", nullable: true, example: "IPA" },
              certificateNumber: { type: "string", nullable: true, description: "Nomor Ijazah.", example: "DN-01/D-SMA/2027/00123" },
              sklNumber: { type: "string", nullable: true, description: "Nomor SKL.", example: "421.3/045/SKL/2027" },
              averageFinalScore: { type: "number", nullable: true, description: "Rata-rata nilai dari e-rapor terakhir siswa (null jika belum ada e-rapor).", example: 87.65 },
            },
          },
          administration: {
            type: "object",
            description: "Data pengesahan kepala sekolah (diambil dari pengaturan e-rapor sekolah).",
            properties: {
              endorsementPlace: { type: "string", nullable: true, example: "Jakarta" },
              endorsementDate: { type: "string", nullable: true, example: "05 Mei 2027" },
              principalTitle: { type: "string", example: "Kepala Sekolah" },
              principalName: { type: "string", nullable: true, example: "Drs. H. Ahmad" },
              principalNip: { type: "string", nullable: true, example: "196801011995011001" },
              principalSignature: { type: "string", nullable: true, description: "URL atau base64 tanda tangan kepala sekolah.", example: null },
            },
          },
        },
      },
    },
    responses: {
      ValidationError: {
        description: "Payload / query / params tidak valid",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
        },
      },
      UnauthorizedError: {
        description: "Token tidak ada, tidak valid, atau kadaluarsa",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
        },
      },
      ForbiddenError: {
        description: "Role tidak diizinkan atau tenant mismatch",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
        },
      },
      NotFoundError: {
        description: "Sekolah atau resource tidak ditemukan",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
        },
      },
      ConflictError: {
        description: "Konflik jadwal atau duplikasi data",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "Cek status API",
        responses: {
          "200": {
            description: "API aktif",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { message: { type: "string", example: "API Tenant SIMS Active" } },
                },
              },
            },
          },
        },
      },
    },

    // 1. Auth
    "/api/v1/{schoolSlug}/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login user tenant",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        accessToken: { type: "string" },
                        refreshToken: { type: "string" },
                        schoolName: { type: "string", example: "SMA TESTING" },
                        user: { $ref: "#/components/schemas/UserSummary" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Perbarui accessToken menggunakan refreshToken",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/RefreshRequest" } } },
        },
        responses: {
          "200": {
            description: "Token baru berhasil diterbitkan (merotasi refreshToken)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        accessToken: { type: "string" },
                        refreshToken: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Logout dan revoke refreshToken",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/RefreshRequest" } } },
        },
        responses: {
          "200": {
            description: "Logout berhasil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "object", properties: { loggedOut: { type: "boolean", example: true } } },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/first-login-change": {
      post: {
        tags: ["Auth"],
        summary: "Ganti password pertama kali (mustSetPassword)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/FirstLoginChangeRequest" } } },
        },
        responses: {
          "200": {
            description: "Password berhasil diubah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "object", properties: { changed: { type: "boolean", example: true } } },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/security-pin": {
      post: {
        tags: ["Auth"],
        summary: "Atur atau ubah Security PIN rahasia untuk lupa password (admin, principal, teacher)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/SetSecurityPinRequest" } } },
        },
        responses: {
          "200": {
            description: "Security PIN berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "object", properties: { configured: { type: "boolean", example: true } } },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Reset password langsung dengan Security PIN rahasia (publik, role admin, principal, teacher)",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ForgotPasswordRequest" } } },
        },
        responses: {
          "200": {
            description: "Password berhasil direset",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "object", properties: { reset: { type: "boolean", example: true } } },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Informasi user yang sedang login",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "Profil user aktif",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/UserSummary" },
                  },
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },

    // 2. Academic Years
    "/api/v1/{schoolSlug}/academic-years": {
      get: {
        tags: ["Academic Years"],
        summary: "List tahun ajaran (admin, atau teacher untuk tahun ajaran aktif)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "isActive", in: "query", schema: { type: "string", enum: ["true", "false"] } },
        ],
        responses: {
          "200": {
            description: "Daftar tahun ajaran",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/AcademicYearDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
      post: {
        tags: ["Academic Years"],
        summary: "Tambah tahun ajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateAcademicYearRequest" } } },
        },
        responses: {
          "201": {
            description: "Tahun ajaran dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AcademicYearDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/academic-years/{id}": {
      patch: {
        tags: ["Academic Years"],
        summary: "Ubah tahun ajaran / semester aktif (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateAcademicYearRequest" } } },
        },
        responses: {
          "200": {
            description: "Tahun ajaran diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AcademicYearDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Academic Years"],
        summary: "Hapus tahun ajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Tahun ajaran dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },

    // 3. Subjects
    "/api/v1/{schoolSlug}/subjects": {
      get: {
        tags: ["Subjects"],
        summary: "List mata pelajaran (admin, atau teacher untuk mapel yang diajar pada tahun ajaran aktif)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar mata pelajaran",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/SubjectDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Subjects"],
        summary: "Tambah mata pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateSubjectRequest" } } },
        },
        responses: {
          "201": {
            description: "Mata pelajaran dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/SubjectDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/subjects/{id}": {
      patch: {
        tags: ["Subjects"],
        summary: "Ubah mata pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateSubjectRequest" } } },
        },
        responses: {
          "200": {
            description: "Mata pelajaran diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/SubjectDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Subjects"],
        summary: "Hapus mata pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Mata pelajaran dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },

    // 4. Teachers
    "/api/v1/{schoolSlug}/teachers": {
      get: {
        tags: ["Teachers"],
        summary: "List guru (admin, principal)",
        description: "Mengambil daftar guru pada sekolah tenant dengan pagination dan pencarian (`name`, `nip`, atau `email`). Dapat diakses oleh `admin` dan `principal`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", description: "Kata kunci pencarian nama, NIP, atau email guru (maks 100 karakter).", schema: { type: "string", maxLength: 100 } },
        ],
        responses: {
          "200": {
            description: "Daftar guru",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/TeacherDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
      post: {
        tags: ["Teachers"],
        summary: "Tambah guru & buat akun login guru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateTeacherRequest" } } },
        },
        responses: {
          "201": {
            description: "Guru & akun berhasil dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/TeacherDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/teachers/import/template": {
      get: {
        tags: ["Teachers"],
        summary: "Download template Excel (.xlsx) import guru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "File template .xlsx (`template_import_guru.xlsx`)",
            content: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
    },
    "/api/v1/{schoolSlug}/teachers/import": {
      post: {
        tags: ["Teachers"],
        summary: "Import data guru dari file Excel/CSV (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: { file: { type: "string", format: "binary" } },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil import guru (partial success)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/BulkImportResultDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/teachers/bulk": {
      post: {
        tags: ["Teachers"],
        summary: "Import massal data guru via JSON array (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["teachers"],
                properties: { teachers: { type: "array", minItems: 1, maxItems: 500, items: { type: "object" } } },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil import guru (partial success)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/BulkImportResultDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/teachers/{id}": {
      get: {
        tags: ["Teachers"],
        summary: "Detail guru (admin, principal)",
        description: "Mengambil detail data guru berdasarkan ID. Dapat diakses oleh `admin` dan `principal`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Detail guru",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/TeacherDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["Teachers"],
        summary: "Ubah data guru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateTeacherRequest" } } },
        },
        responses: {
          "200": {
            description: "Data guru diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/TeacherDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Teachers"],
        summary: "Hapus guru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Guru dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },

    // 5. Students
    "/api/v1/{schoolSlug}/students": {
      get: {
        tags: ["Students"],
        summary: "List siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["active", "inactive"] } },
        ],
        responses: {
          "200": {
            description: "Daftar siswa",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/StudentDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
      post: {
        tags: ["Students"],
        summary: "Tambah siswa & buat akun login siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateStudentRequest" } } },
        },
        responses: {
          "201": {
            description: "Siswa & akun berhasil dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/StudentDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/students/import/template": {
      get: {
        tags: ["Students"],
        summary: "Download template Excel (.xlsx) import siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "File template .xlsx (`template_import_siswa.xlsx`)",
            content: {
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
    },
    "/api/v1/{schoolSlug}/students/import": {
      post: {
        tags: ["Students"],
        summary: "Import data siswa dari file Excel/CSV (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: { file: { type: "string", format: "binary" } },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil import siswa (partial success)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/BulkImportResultDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/students/bulk": {
      post: {
        tags: ["Students"],
        summary: "Import massal data siswa via JSON array (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["students"],
                properties: { students: { type: "array", minItems: 1, maxItems: 500, items: { type: "object" } } },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil import siswa (partial success)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/BulkImportResultDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/students/{id}": {
      get: {
        tags: ["Students"],
        summary: "Detail siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Detail siswa",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/StudentDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["Students"],
        summary: "Ubah data siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateStudentRequest" } } },
        },
        responses: {
          "200": {
            description: "Data siswa diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/StudentDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Students"],
        summary: "Hapus siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Siswa dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/students/{id}/photo": {
      post: {
        tags: ["Students"],
        summary: "Unggah pas foto siswa (admin, student) — alias /students/{id}/pas-foto",
        description:
          "Upload `multipart/form-data` pada field `pasFoto`, `photo`, `foto`, atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB). Disimpan sebagai Data URL base64 di field `pasFoto`. Role `student` hanya dapat mengunggah pas foto miliknya sendiri.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  pasFoto: { type: "string", format: "binary" },
                  photo: { type: "string", format: "binary" },
                  foto: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Pas foto siswa berhasil diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/StudentDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["Students"],
        summary: "Unggah / ganti pas foto siswa (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/students/{id}/photo`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Pas foto siswa berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["Students"],
        summary: "Unggah / ganti pas foto siswa (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/students/{id}/photo`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Pas foto siswa berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 6. Classes
    "/api/v1/{schoolSlug}/classes": {
      get: {
        tags: ["Classes"],
        summary: "List kelas (admin, atau teacher untuk kelas wali/yang diajar)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/ClassDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Classes"],
        summary: "Tambah kelas (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateClassRequest" } } },
        },
        responses: {
          "201": {
            description: "Kelas dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ClassDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/classes/{id}": {
      patch: {
        tags: ["Classes"],
        summary: "Ubah data kelas (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateClassRequest" } } },
        },
        responses: {
          "200": {
            description: "Data kelas diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ClassDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Classes"],
        summary: "Hapus kelas (admin, ditolak jika masih ada siswa terdaftar)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Kelas dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/classes/{id}/homeroom": {
      put: {
        tags: ["Classes"],
        summary: "Set atau hapus wali kelas (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/SetHomeroomRequest" } } },
        },
        responses: {
          "200": {
            description: "Wali kelas diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ClassDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/classes/{id}/students": {
      get: {
        tags: ["Classes"],
        summary: "List siswa dalam kelas (admin, atau teacher wali/yang mengajar kelas tersebut)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar siswa dalam kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/ClassStudentDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Classes"],
        summary: "Daftarkan siswa massal ke kelas (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AddClassStudentsRequest" } } },
        },
        responses: {
          "201": {
            description: "Siswa didaftarkan ke kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        classId: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fc5" },
                        academicYearId: { type: "string", example: "6b2e5bc6507a1a9b1bfe4fa9" },
                        enrolledCount: { type: "integer", example: 1 },
                        studentIds: { type: "array", items: { type: "string" } },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },

    // 7. Accounts
    "/api/v1/{schoolSlug}/accounts/admin": {
      post: {
        tags: ["Accounts"],
        summary: "Tambah akun TU admin sekolah oleh super_service",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CreateTuAdminRequest" } },
          },
        },
        responses: {
          "201": {
            description: "Akun TU admin berhasil dibuat",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SuccessObject" } } },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/accounts": {
      get: {
        tags: ["Accounts"],
        summary: "List akun user tenant (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "role", in: "query", schema: { type: "string", enum: ["admin", "principal", "teacher", "student"] } },
          { name: "status", in: "query", schema: { type: "string", enum: ["active", "inactive"] } },
        ],
        responses: {
          "200": {
            description: "Daftar akun",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/AccountDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/accounts/bulk": {
      post: {
        tags: ["Accounts"],
        summary: "Aksi massal akun (activate / deactivate / revoke_tokens) (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/BulkAccountsRequest" } } },
        },
        responses: {
          "200": {
            description: "Aksi massal berhasil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        action: { type: "string", enum: ["activate", "deactivate", "revoke_tokens"], example: "activate" },
                        requestedCount: { type: "integer", example: 1 },
                        affectedCount: { type: "integer", example: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/accounts/{id}": {
      patch: {
        tags: ["Accounts"],
        summary: "Ubah status, role, email, atau password akun (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateAccountRequest" } } },
        },
        responses: {
          "200": {
            description: "Akun diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AccountDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Accounts"],
        summary: "Hapus permanen akun user (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Akun berhasil dihapus" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/accounts/{id}/reset-password": {
      post: {
        tags: ["Accounts"],
        summary: "Reset password akun oleh admin (ke tanggal_lahir guru/siswa atau newPassword)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: false,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ResetAccountPasswordRequest" } } },
        },
        responses: {
          "200": {
            description: "Password berhasil direset & token user di-revoke",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      allOf: [
                        { $ref: "#/components/schemas/AccountDto" },
                        {
                          type: "object",
                          properties: {
                            resetToDefault: { type: "boolean", example: true },
                          },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 8. Invoices
    "/api/v1/{schoolSlug}/invoices": {
      get: {
        tags: ["Invoices"],
        summary: "List invois sekolah (admin, read-only dari DB admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar invois sekolah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/InvoiceDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/invoices/{id}": {
      get: {
        tags: ["Invoices"],
        summary: "Detail invois sekolah (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Detail invois",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/InvoiceDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 9. Schedules
    "/api/v1/{schoolSlug}/schedules": {
      get: {
        tags: ["Schedules"],
        summary: "List jadwal pelajaran (admin, principal, teacher, student)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "subjectId", in: "query", schema: { type: "string" } },
          { name: "teacherId", in: "query", schema: { type: "string" } },
          { name: "day", in: "query", schema: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] } },
          { name: "search", in: "query", description: "Cari berdasarkan nama/tingkat/jurusan kelas, nama/kode mapel, atau nama/NIP guru", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar jadwal beserta objek relasi academicYear, class, subject, dan teacher",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/ScheduleDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Schedules"],
        summary: "Tambah jadwal pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateScheduleRequest" } } },
        },
        responses: {
          "201": {
            description: "Jadwal dibuat (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ScheduleDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/schedules/{id}": {
      patch: {
        tags: ["Schedules"],
        summary: "Ubah jadwal pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateScheduleRequest" } } },
        },
        responses: {
          "200": {
            description: "Jadwal diperbarui (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ScheduleDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
      delete: {
        tags: ["Schedules"],
        summary: "Hapus jadwal pelajaran (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Jadwal dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 10. Attendances
    "/api/v1/{schoolSlug}/attendances": {
      get: {
        tags: ["Attendances"],
        summary: "List absensi siswa (admin, principal, semua teacher, student)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "studentId", in: "query", schema: { type: "string" } },
          { name: "date", in: "query", schema: { type: "string", example: "2026-12-25" } },
          { name: "startDate", in: "query", schema: { type: "string", example: "2026-12-01" } },
          { name: "endDate", in: "query", schema: { type: "string", example: "2026-12-31" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["hadir", "izin", "sakit", "alpa"] } },
          { name: "search", in: "query", description: "Cari berdasarkan nama/NISN siswa atau nama/tingkat/jurusan kelas", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar absensi beserta objek relasi student, class, dan recordedByUser",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/AttendanceDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Attendances"],
        summary: "Input absensi massal harian per kelas (upsert, teacher wali kelas / admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/BulkUpsertAttendanceRequest" } } },
        },
        responses: {
          "200": {
            description: "Absensi diproses",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        classId: { type: "string", example: "6b2e5bc9507a1a9b1bfe4fc5" },
                        date: { type: "string", example: "2026-12-25" },
                        totalProcessed: { type: "integer", example: 1 },
                        insertedCount: { type: "integer", example: 1 },
                        updatedCount: { type: "integer", example: 0 },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/attendances/{id}": {
      patch: {
        tags: ["Attendances"],
        summary: "Koreksi status absensi (teacher wali kelas / admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateAttendanceRequest" } } },
        },
        responses: {
          "200": {
            description: "Status absensi diperbarui (beserta objek relasi student, class, recordedByUser)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AttendanceDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 11. Grades
    "/api/v1/{schoolSlug}/grades": {
      get: {
        tags: ["Grades"],
        summary: "List nilai siswa (admin, principal, teacher, student)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "studentId", in: "query", schema: { type: "string" } },
          { name: "subjectId", in: "query", schema: { type: "string" } },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
          { name: "type", in: "query", schema: { type: "string", enum: ["tugas", "uts", "uas"] } },
          { name: "search", in: "query", description: "Cari berdasarkan nama/NISN siswa, nama/kode mapel, atau nama/tingkat/jurusan kelas", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar nilai beserta objek relasi student, subject, academicYear, class, dan teacher",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/GradeDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Grades"],
        summary: "Tambah nilai siswa (teacher pengampu)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateGradeRequest" } } },
        },
        responses: {
          "201": {
            description: "Nilai ditambahkan (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/GradeDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/grades/{id}": {
      patch: {
        tags: ["Grades"],
        summary: "Ubah nilai siswa (teacher pengampu)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateGradeRequest" } } },
        },
        responses: {
          "200": {
            description: "Nilai diperbarui (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/GradeDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      delete: {
        tags: ["Grades"],
        summary: "Hapus nilai siswa (teacher pengampu)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Nilai dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 11b. Report Cards (E-Rapor)
    "/api/v1/{schoolSlug}/report-cards/submit-subject": {
      post: {
        tags: ["Report Cards"],
        summary: "Kirim nilai mapel ke wali kelas (teacher pengampu)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/SubmitReportCardSubjectRequest" } } },
        },
        responses: {
          "200": {
            description: "Nilai mapel berhasil dikirim ke wali kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        status: { type: "string", example: "submitted" },
                        academicYearId: { type: "string" },
                        academicYear: { type: "string", example: "2026/2027" },
                        semester: { type: "string", enum: ["ganjil", "genap"] },
                        class: { type: "object", properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } } },
                        subject: { type: "object", properties: { id: { type: "string" }, code: { type: "string" }, name: { type: "string" } } },
                        teacher: { type: "object", properties: { id: { type: "string" }, name: { type: "string" } } },
                        weights: { type: "object", properties: { tugas: { type: "number" }, uts: { type: "number" }, uas: { type: "number" } } },
                        submittedAt: { type: "string", format: "date-time" },
                        totalStudents: { type: "integer" },
                        items: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              studentId: { type: "string" },
                              studentName: { type: "string", nullable: true },
                              nisn: { type: "string", nullable: true },
                              tugasScore: { type: "number", nullable: true },
                              utsScore: { type: "number", nullable: true },
                              uasScore: { type: "number", nullable: true },
                              finalScore: { type: "number" },
                              predicate: { type: "string" },
                              description: { type: "string", nullable: true },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/homeroom/submissions": {
      get: {
        tags: ["Report Cards"],
        summary: "Lihat status submission nilai mapel untuk kelas wali (teacher wali kelas)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
        ],
        responses: {
          "200": {
            description: "Daftar status submission mapel per kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        class: { type: "object", nullable: true },
                        academicYearId: { type: "string" },
                        academicYear: { type: "string" },
                        semester: { type: "string", enum: ["ganjil", "genap"] },
                        totalStudents: { type: "integer" },
                        totalScheduledSubjects: { type: "integer" },
                        totalSubmittedSubjects: { type: "integer" },
                        subjects: { type: "array", items: { type: "object" } },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/homeroom/validate": {
      post: {
        tags: ["Report Cards"],
        summary: "Validasi nilai mapel & rekap absensi oleh wali kelas (teacher wali kelas)",
        description:
          "Memvalidasi seluruh nilai mapel kelas yang sudah disubmit dan menghitung rekap absensi siswa. Pada `studentNotes`, wali kelas dapat mengisi `homeroomNotes`, `promotionDecision`, serta opsional `promotedToGrade` saat `promotionDecision = 'naik_kelas'` (jika tidak diisi, tingkat kelas tujuan dihitung otomatis +1 dari `class.grade`).",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/HomeroomValidateReportCardRequest" } } },
        },
        responses: {
          "200": {
            description: "E-Rapor kelas berhasil divalidasi",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        class: { type: "object" },
                        academicYearId: { type: "string" },
                        academicYear: { type: "string" },
                        semester: { type: "string", enum: ["ganjil", "genap"] },
                        validatedSubjectsCount: { type: "integer" },
                        validatedStudentsCount: { type: "integer" },
                        validatedAt: { type: "string", format: "date-time" },
                        status: { type: "string", example: "validated" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/homeroom/forward-to-tu": {
      post: {
        tags: ["Report Cards"],
        summary: "Teruskan E-Rapor kelas yang sudah divalidasi ke TU (teacher wali kelas)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/HomeroomForwardReportCardRequest" } } },
        },
        responses: {
          "200": {
            description: "E-Rapor kelas berhasil diteruskan ke TU",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        class: { type: "object" },
                        academicYearId: { type: "string" },
                        academicYear: { type: "string" },
                        semester: { type: "string", enum: ["ganjil", "genap"] },
                        forwardedCount: { type: "integer" },
                        forwardedAt: { type: "string", format: "date-time" },
                        status: { type: "string", example: "forwarded_to_tu" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/notify-homeroom": {
      post: {
        tags: ["Report Cards"],
        summary: "Kirim notifikasi ke wali kelas untuk validasi E-Rapor (alias /report-card/notify-homeroom)",
        description:
          "Menyimpan notifikasi in-app di koleksi `notifications` untuk wali kelas dan mengirim email via Resend jika `RESEND_API_KEY` dikonfigurasi. Role: `admin`, `principal`, atau `teacher` (khusus pengampu/wali kelas tersebut).",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["classId"],
                additionalProperties: false,
                properties: {
                  classId: { type: "string", example: "6b2e5bc8507a1a9b1bfe4fb9" },
                  academicYearId: { type: "string", example: "6b2e5bc6507a1a9b1bfe4fa9" },
                  semester: { type: "string", enum: ["ganjil", "genap"] },
                  subjectId: { type: "string", example: "6b2e5bc7507a1a9b1bfe4faf" },
                  message: { type: "string", minLength: 1, maxLength: 1000 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Notifikasi berhasil dikirim ke wali kelas" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards": {
      get: {
        tags: ["Report Cards"],
        summary: "List E-Rapor (admin/TU, principal, teacher wali kelas)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
          { name: "status", in: "query", schema: { type: "string", enum: ["validated", "forwarded_to_tu", "published"] } },
          { name: "studentId", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar E-Rapor",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/ReportCardDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/my": {
      get: {
        tags: ["Report Cards"],
        summary: "Akses E-Rapor milik siswa yang sudah diterbitkan (student)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
        ],
        responses: {
          "200": {
            description: "Daftar E-Rapor siswa yang sudah berstatus published",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/ReportCardDto" } },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/{id}": {
      get: {
        tags: ["Report Cards"],
        summary: "Detail E-Rapor (admin, principal, teacher wali kelas, student)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Detail lengkap E-Rapor",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ReportCardDto" },
                  },
                },
              },
            },
          },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/monitoring/penilaian": {
      get: {
        tags: ["Monitoring"],
        summary: "Ambil ringkasan monitoring input nilai guru per kelas & mapel (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "academicYearId", in: "query", required: false, schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
          { name: "semester", in: "query", required: false, schema: { type: "string", enum: ["ganjil", "genap"] } },
        ],
        responses: {
          "200": { description: "Ringkasan monitoring penilaian berhasil diambil" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/monitoring/penilaian/classes/{classId}/subjects/{subjectId}/scores": {
      get: {
        tags: ["Monitoring"],
        summary: "Ambil detail nilai siswa per kelas & mapel untuk monitoring (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "classId", in: "path", required: true, schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
          { name: "subjectId", in: "path", required: true, schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
          { name: "academicYearId", in: "query", required: false, schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
          { name: "semester", in: "query", required: false, schema: { type: "string", enum: ["ganjil", "genap"] } },
        ],
        responses: {
          "200": { description: "Detail nilai siswa berhasil diambil" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/monitoring/penilaian/reminders": {
      post: {
        tags: ["Monitoring"],
        summary: "Kirim pengingat in-app input nilai ke wali kelas & guru mapel (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["message"],
                properties: {
                  academicYearId: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
                  semester: { type: "string", enum: ["ganjil", "genap"] },
                  classIds: { type: "array", items: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
                  teacherIds: { type: "array", items: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
                  teacherUserIds: { type: "array", items: { type: "string", pattern: "^[a-fA-F0-9]{24}$" } },
                  message: { type: "string", minLength: 1, maxLength: 1000 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Pengingat berhasil dikirim ke inbox notifikasi" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/settings": {
      get: {
        tags: ["Report Cards"],
        summary: "Ambil pengaturan mode rapor TU & administrasi pengesahan rapor (admin, principal, teacher)",
        description: "Mengembalikan raporMode aktif global per sekolah ('semester' | 'promotion', default 'semester') serta metadata pengesahan rapor untuk disinkronkan saat onMounted.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "Pengaturan administrasi rapor sekolah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ReportCardSettingsDto" },
                  },
                },
              },
            },
          },
        },
      },
      put: {
        tags: ["Report Cards"],
        summary: "Simpan pengaturan mode rapor TU & administrasi pengesahan rapor (admin, principal)",
        description: "Memperbarui raporMode ('semester' | 'promotion') global per sekolah dan/atau metadata pengesahan rapor.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ReportCardSettingsRequest" } } },
        },
        responses: {
          "200": {
            description: "Pengaturan rapor diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ReportCardSettingsDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/{id}/print": {
      post: {
        tags: ["Report Cards"],
        summary: "Cetak E-Rapor per siswa oleh wali kelas & terbitkan ke siswa (teacher wali kelas)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: false,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ReportCardSettingsRequest" } } },
        },
        responses: {
          "200": {
            description: "Payload JSON E-Rapor siap cetak",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/ReportCardDto" },
                  },
                },
              },
            },
          },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/report-cards/class/{classId}/print": {
      post: {
        tags: ["Report Cards"],
        summary: "Cetak massal E-Rapor satu kelas oleh wali kelas & terbitkan ke siswa (teacher wali kelas)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "classId", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: false,
          content: { "application/json": { schema: { $ref: "#/components/schemas/PrintClassReportCardsRequest" } } },
        },
        responses: {
          "200": {
            description: "Daftar payload JSON E-Rapor siap cetak untuk satu kelas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        class: { type: "object" },
                        academicYearId: { type: "string" },
                        academicYear: { type: "string" },
                        semester: { type: "string", enum: ["ganjil", "genap"] },
                        totalPrinted: { type: "integer" },
                        printedAt: { type: "string", format: "date-time" },
                        items: { type: "array", items: { $ref: "#/components/schemas/ReportCardDto" } },
                      },
                    },
                  },
                },
              },
            },
          },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },

    // 12. Journals
    "/api/v1/{schoolSlug}/journals": {
      get: {
        tags: ["Journals"],
        summary: "List jurnal mengajar (admin, principal, teacher)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "teacherId", in: "query", schema: { type: "string" } },
          { name: "scheduleId", in: "query", schema: { type: "string" } },
          { name: "date", in: "query", schema: { type: "string" } },
          { name: "startDate", in: "query", schema: { type: "string" } },
          { name: "endDate", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", description: "Cari berdasarkan topic, notes, nama/NIP guru, nama kelas, atau nama/kode mapel", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar jurnal beserta objek relasi teacher, schedule, class, dan subject",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/JournalDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Journals"],
        summary: "Tambah jurnal mengajar (teacher pemilik jadwal)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateJournalRequest" } } },
        },
        responses: {
          "201": {
            description: "Jurnal dibuat (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/JournalDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/ConflictError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/journals/{id}": {
      patch: {
        tags: ["Journals"],
        summary: "Ubah jurnal mengajar (teacher pemilik)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateJournalRequest" } } },
        },
        responses: {
          "200": {
            description: "Jurnal diperbarui (beserta objek relasi)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/JournalDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      delete: {
        tags: ["Journals"],
        summary: "Hapus jurnal mengajar (teacher pemilik)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Jurnal dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 13. Announcements
    "/api/v1/{schoolSlug}/announcements": {
      get: {
        tags: ["Announcements"],
        summary: "List pengumuman (semua role login)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "targetRole", in: "query", schema: { type: "string", enum: ["admin", "principal", "teacher", "student"] } },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar pengumuman",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/AnnouncementDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
      post: {
        tags: ["Announcements"],
        summary: "Buat pengumuman (admin, principal, teacher)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateAnnouncementRequest" } } },
        },
        responses: {
          "201": {
            description: "Pengumuman dibuat",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AnnouncementDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/announcements/targets": {
      get: {
        tags: ["Announcements"],
        summary: "Daftar target kelas yang diizinkan untuk pengumuman (admin, principal, teacher)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "Daftar kelas tujuan pengumuman",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AnnouncementTargetsResponseDto" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/v1/{schoolSlug}/announcements/{id}": {
      get: {
        tags: ["Announcements"],
        summary: "Detail pengumuman (login semua role)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Detail pengumuman beserta status dan readCount",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AnnouncementDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["Announcements"],
        summary: "Ubah pengumuman (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateAnnouncementRequest" } } },
        },
        responses: {
          "200": {
            description: "Pengumuman diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AnnouncementDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      delete: {
        tags: ["Announcements"],
        summary: "Hapus pengumuman (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": { description: "Pengumuman dihapus", content: { "application/json": { schema: { $ref: "#/components/schemas/DeleteResult" } } } },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/announcements/{id}/publish": {
      post: {
        tags: ["Announcements"],
        summary: "Publish pengumuman (admin, principal)",
        description: "Mengubah status pengumuman menjadi `published` dan memperbarui `publishedAt` ke waktu saat ini.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Status pengumuman diperbarui ke published",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        status: { type: "string", example: "published" },
                      },
                    },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/announcements/{id}/archive": {
      post: {
        tags: ["Announcements"],
        summary: "Arsipkan pengumuman (admin, principal)",
        description: "Mengubah status pengumuman menjadi `archived`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        responses: {
          "200": {
            description: "Status pengumuman diperbarui ke archived",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        status: { type: "string", example: "archived" },
                      },
                    },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/announcements/{id}/notify": {
      post: {
        tags: ["Announcements"],
        summary: "Kirim notifikasi pengumuman (admin, principal)",
        description: "Kanal `in_app` mengirim dokumen ke koleksi `notifications` (`type: announcement_notify`). Kanal `wa` dan `email` saat ini masih stub.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }, { $ref: "#/components/parameters/ResourceId" }],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  channels: {
                    type: "array",
                    items: { type: "string", enum: ["in_app", "wa", "email"] },
                    default: ["in_app"],
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil pengiriman notifikasi",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        announcementId: { type: "string" },
                        sentCount: { type: "integer" },
                        failedCount: { type: "integer" },
                        channels: { type: "array", items: { type: "string" } },
                      },
                    },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 14. Principal Dashboard
    "/api/v1/{schoolSlug}/principal/dashboard-summary": {
      get: {
        tags: ["Principal"],
        summary: "Ringkasan dashboard kepala sekolah (principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "date", in: "query", schema: { type: "string", example: "2026-12-25" } },
        ],
        responses: {
          "200": {
            description: "Ringkasan dashboard",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        timezone: { type: "string", example: "Asia/Jakarta" },
                        date: { type: "string", example: "2026-12-25" },
                        activeAcademicYear: {
                          type: "object",
                          nullable: true,
                          properties: { id: { type: "string" }, year: { type: "string" }, activeSemester: { type: "string" } },
                        },
                        counts: {
                          type: "object",
                          properties: {
                            totalStudents: { type: "integer" },
                            activeStudents: { type: "integer" },
                            totalTeachers: { type: "integer" },
                            totalClasses: { type: "integer" },
                            totalSubjects: { type: "integer" },
                            totalSchedules: { type: "integer" },
                            totalAnnouncements: { type: "integer" },
                          },
                        },
                        attendanceToday: {
                          type: "object",
                          properties: {
                            date: { type: "string" },
                            hadir: { type: "integer" },
                            izin: { type: "integer" },
                            sakit: { type: "integer" },
                            alpa: { type: "integer" },
                            total: { type: "integer" },
                          },
                        },
                        journalsToday: { type: "integer" },
                        averageGrade: { type: "number", nullable: true },
                        recentAnnouncements: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              id: { type: "string" },
                              title: { type: "string" },
                              targetRoles: { type: "array", items: { type: "string" } },
                              publishedAt: { type: "string", format: "date-time" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },

    // 15. Student Portal
    "/api/v1/{schoolSlug}/student/portal": {
      get: {
        tags: ["Student Portal"],
        summary: "Portal agregat siswa (student)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "Data portal siswa",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        profile: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            nisn: { type: "string" },
                            name: { type: "string" },
                            gender: { type: "string", enum: ["L", "P"] },
                            status: { type: "string", enum: ["active", "inactive"] },
                          },
                        },
                        academicYear: {
                          type: "object",
                          nullable: true,
                          properties: { id: { type: "string" }, year: { type: "string" }, activeSemester: { type: "string" } },
                        },
                        class: {
                          type: "object",
                          nullable: true,
                          properties: { id: { type: "string" }, name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
                        },
                        schedules: { type: "array", items: { type: "object" } },
                        attendanceSummary: {
                          type: "object",
                          properties: {
                            hadir: { type: "integer" },
                            izin: { type: "integer" },
                            sakit: { type: "integer" },
                            alpa: { type: "integer" },
                            total: { type: "integer" },
                          },
                        },
                        recentAttendances: { type: "array", items: { type: "object" } },
                        grades: { type: "array", items: { type: "object" } },
                        announcements: { type: "array", items: { type: "object" } },
                      },
                    },
                  },
                },
              },
            },
          },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 16. Public Schedule
    "/api/v1/{schoolSlug}/public/schedule": {
      get: {
        tags: ["Public"],
        summary: "Jadwal pelajaran publik (tanpa login)",
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "semester", in: "query", schema: { type: "string", enum: ["ganjil", "genap"] } },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "day", in: "query", schema: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] } },
        ],
        responses: {
          "200": {
            description: "Daftar jadwal publik",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          semester: { type: "string", enum: ["ganjil", "genap"] },
                          day: { type: "string", enum: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] },
                          startTime: { type: "string", example: "07:30" },
                          endTime: { type: "string", example: "09:30" },
                          class: {
                            type: "object",
                            nullable: true,
                            properties: { name: { type: "string" }, grade: { type: "string" }, major: { type: "string", nullable: true } },
                          },
                          subject: {
                            type: "object",
                            nullable: true,
                            properties: { code: { type: "string" }, name: { type: "string" } },
                          },
                          teacher: {
                            type: "object",
                            nullable: true,
                            properties: { name: { type: "string" } },
                          },
                        },
                      },
                    },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },

    // 17. Alumni
    "/api/v1/{schoolSlug}/alumni": {
      get: {
        tags: ["Alumni"],
        summary: "List daftar alumni (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          { name: "academicYearId", in: "query", schema: { type: "string" } },
          { name: "graduationYear", in: "query", schema: { type: "string" } },
          { name: "classId", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Daftar alumni",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { type: "array", items: { $ref: "#/components/schemas/AlumniItemDto" } },
                    meta: { $ref: "#/components/schemas/MetaPagination" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
      post: {
        tags: ["Alumni"],
        summary: "Luluskan siswa secara manual (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["studentId"],
                properties: {
                  studentId: { type: "string" },
                  academicYearId: { type: "string" },
                  classId: { type: "string" },
                  graduationDate: { type: "string", example: "2027-05-05" },
                  graduationYear: { type: "string", example: "2027" },
                  certificateNumber: { type: "string", nullable: true },
                  sklNumber: { type: "string", nullable: true },
                  notes: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Siswa berhasil diluluskan",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniItemDto" },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { description: "ALREADY_GRADUATED atau DUPLICATE_CERTIFICATE_NUMBER" },
        },
      },
    },
    "/api/v1/{schoolSlug}/alumni/{studentId}": {
      get: {
        tags: ["Alumni"],
        summary: "Detail arsip kelulusan alumni (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "studentId", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Detail alumni",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniDetailDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["Alumni"],
        summary: "Perbarui metadata kelulusan / nomor ijazah / SKL (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "studentId", in: "path", required: true, schema: { type: "string" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  graduationDate: { type: "string", example: "2027-05-05" },
                  graduationYear: { type: "string", example: "2027" },
                  certificateNumber: { type: "string", nullable: true },
                  sklNumber: { type: "string", nullable: true },
                  notes: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Data alumni diperbarui",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniDetailDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { description: "DUPLICATE_CERTIFICATE_NUMBER" },
        },
      },
    },
    "/api/v1/{schoolSlug}/alumni/{studentId}/certificate": {
      get: {
        tags: ["Alumni"],
        summary: "Data JSON siap cetak SKL / Ijazah alumni (admin, principal)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { name: "studentId", in: "path", required: true, schema: { type: "string" } },
          { name: "type", in: "query", schema: { type: "string", enum: ["skl", "ijazah"], default: "skl" } },
        ],
        responses: {
          "200": {
            description: "Data cetak SKL / Ijazah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniCertificateDto" },
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/alumni/{studentId}/print": {
      get: {
        tags: ["Alumni"],
        summary: "Ambil data siap cetak SKL / Ijazah alumni (admin, principal)",
        description:
          "Mengembalikan payload JSON siap cetak untuk SKL atau Ijazah alumni (tanpa mencatat audit log). Cocok digunakan untuk pratinjau cetak di frontend.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          {
            name: "studentId",
            in: "path",
            required: true,
            description: "ID siswa alumni (ObjectId 24 karakter hex).",
            schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "6b2e5bc9507a1a9b1bfe4fbe" },
          },
          {
            name: "type",
            in: "query",
            required: false,
            description: "Jenis dokumen cetak: `skl` (default) atau `ijazah`.",
            schema: { type: "string", enum: ["skl", "ijazah"], default: "skl" },
          },
        ],
        responses: {
          "200": {
            description: "Data cetak SKL / Ijazah berhasil diambil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniCertificateDto" },
                  },
                },
                example: {
                  success: true,
                  data: {
                    type: "skl",
                    school: {
                      id: "6b2d16687d43627f2158a4fe",
                      name: "SMA TESTING NEW",
                      schoolName: "SMA TESTING NEW",
                      npsn: "20101234",
                      logoGaruda: "data:image/svg+xml;base64,...",
                      logoTutWuriHandayani: "data:image/svg+xml;base64,...",
                      nomenklaturKementerian:
                        "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
                    },
                    student: {
                      studentId: "6b2e5bc9507a1a9b1bfe4fbe",
                      nisn: "9900112201",
                      name: "Andi Pratama",
                      gender: "L",
                      birthPlace: "Jakarta",
                      tanggal_lahir: "101008",
                      parents: {
                        fatherName: "Ahmad Santoso",
                        motherName: "Siti Aminah",
                      },
                    },
                    graduation: {
                      academicYear: "2026/2027",
                      graduationYear: "2027",
                      graduationDate: "2027-05-05",
                      className: "XII IPA 1",
                      major: "IPA",
                      certificateNumber: "DN-01/D-SMA/2027/00123",
                      sklNumber: "421.3/045/SKL/2027",
                      averageFinalScore: 87.65,
                    },
                    administration: {
                      endorsementPlace: "Jakarta",
                      endorsementDate: "05 Mei 2027",
                      principalTitle: "Kepala Sekolah",
                      principalName: "Drs. H. Ahmad",
                      principalNip: "196801011995011001",
                      principalSignature: null,
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Alumni"],
        summary: "Cetak SKL / Ijazah alumni & catat audit log (admin, principal)",
        description:
          "Mengembalikan payload JSON siap cetak untuk SKL atau Ijazah alumni sekaligus mencatat aktivitas cetak (`alumni.print`) ke `audit_logs`. Nilai `type` diambil dari `body.type`, lalu `query.type`, dengan default `skl`.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          {
            name: "studentId",
            in: "path",
            required: true,
            description: "ID siswa alumni (ObjectId 24 karakter hex).",
            schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "6b2e5bc9507a1a9b1bfe4fbe" },
          },
          {
            name: "type",
            in: "query",
            required: false,
            description: "Jenis dokumen cetak jika tidak dikirim di body: `skl` (default) atau `ijazah`.",
            schema: { type: "string", enum: ["skl", "ijazah"], default: "skl" },
          },
        ],
        requestBody: {
          required: false,
          description: "Opsional. Jika tidak dikirim, `type` akan fallback ke query param atau `skl`.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                  type: {
                    type: "string",
                    enum: ["skl", "ijazah"],
                    default: "skl",
                    description: "Jenis dokumen yang dicetak.",
                  },
                },
              },
              example: {
                type: "ijazah",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Data cetak SKL / Ijazah berhasil diambil dan tercatat di audit log",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AlumniCertificateDto" },
                  },
                },
                example: {
                  success: true,
                  data: {
                    type: "ijazah",
                    school: {
                      id: "6b2d16687d43627f2158a4fe",
                      name: "SMA TESTING NEW",
                      schoolName: "SMA TESTING NEW",
                      npsn: "20101234",
                      logoGaruda: "data:image/svg+xml;base64,...",
                      logoTutWuriHandayani: "data:image/svg+xml;base64,...",
                      nomenklaturKementerian:
                        "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
                    },
                    student: {
                      studentId: "6b2e5bc9507a1a9b1bfe4fbe",
                      nisn: "9900112201",
                      name: "Andi Pratama",
                      gender: "L",
                      birthPlace: "Jakarta",
                      tanggal_lahir: "101008",
                      parents: {
                        fatherName: "Ahmad Santoso",
                        motherName: "Siti Aminah",
                      },
                    },
                    graduation: {
                      academicYear: "2026/2027",
                      graduationYear: "2027",
                      graduationDate: "2027-05-05",
                      className: "XII IPA 1",
                      major: "IPA",
                      certificateNumber: "DN-01/D-SMA/2027/00123",
                      sklNumber: "421.3/045/SKL/2027",
                      averageFinalScore: 87.65,
                    },
                    administration: {
                      endorsementPlace: "Jakarta",
                      endorsementDate: "05 Mei 2027",
                      principalTitle: "Kepala Sekolah",
                      principalName: "Drs. H. Ahmad",
                      principalNip: "196801011995011001",
                      principalSignature: null,
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/super-service/auth/login": {
      post: {
        tags: ["Super Service Auth"],
        summary: "Login akun super_service",
        description:
          "Autentikasi user dengan role `super_service` pada koleksi `vendor_admin` di DB admin. Minimal salah satu `username` atau `email` wajib diisi.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["password"],
                properties: {
                  username: { type: "string", example: "superservice" },
                  email: { type: "string", format: "email", example: "superservice@sims.id" },
                  password: { type: "string", format: "password", example: "password123" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        message: { type: "string", example: "Login berhasil." },
                        user: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            _id: { type: "string" },
                            username: { type: "string", nullable: true },
                            email: { type: "string", nullable: true },
                            fullName: { type: "string", nullable: true },
                            role: { type: "string", example: "super_service" },
                          },
                        },
                        token: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/super-service/auth/logout": {
      post: {
        tags: ["Super Service Auth"],
        summary: "Logout akun super_service",
        description:
          "Me-revoke Bearer token aktif (jika dikirim pada header `Authorization`) ke `super_service_revoked_tokens` dan menghapus cookie `token`.",
        security: [{ bearerAuth: [] }, {}],
        responses: {
          "200": {
            description: "Logout berhasil",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        loggedOut: { type: "boolean", example: true },
                        message: { type: "string", example: "Logout berhasil." },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/v1/super-service/auth/me": {
      get: {
        tags: ["Super Service Auth"],
        summary: "Profil user super_service yang sedang login",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Profil super_service",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        user: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            _id: { type: "string" },
                            username: { type: "string", nullable: true },
                            email: { type: "string", nullable: true },
                            fullName: { type: "string", nullable: true },
                            role: { type: "string", example: "super_service" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/super-service/auth/change-password": {
      post: {
        tags: ["Super Service Auth"],
        summary: "Ubah password super_service",
        description:
          "Memverifikasi `oldPassword`, memperbarui `passwordHash`, dan langsung me-revoke token aktif saat ini.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["oldPassword", "newPassword"],
                properties: {
                  oldPassword: { type: "string", format: "password" },
                  newPassword: { type: "string", format: "password", minLength: 6, maxLength: 100 },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Password berhasil diubah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        changed: { type: "boolean", example: true },
                        message: {
                          type: "string",
                          example: "Password berhasil diubah, silakan login ulang.",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/super-service/schools": {
      get: {
        tags: ["Super Service Auth"],
        summary: "List sekolah beserta schoolSlug (super_service)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/PageQuery" },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 50 } },
          { name: "search", in: "query", schema: { type: "string", maxLength: 100 } },
          { name: "status", in: "query", schema: { type: "string", default: "paid" } },
        ],
        responses: {
          "200": {
            description: "Daftar sekolah",
            content: { "application/json": { schema: { $ref: "#/components/schemas/SuccessList" } } },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile": {
      get: {
        tags: ["School Profile"],
        summary: "Ambil profil sekolah publik (fotoProfile, visi, misi, logo)",
        description: "Endpoint publik (tidak memerlukan Bearer token). Mengembalikan profil sekolah termasuk `visi`, `misi`, `logo_sekolah`, kop surat, dan aset cetak.",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": {
            description: "Profil sekolah",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        schoolId: { type: "string", nullable: true },
                        schoolName: { type: "string", nullable: true },
                        npsn: {
                          type: "string",
                          nullable: true,
                          pattern: "^\\d{8}$",
                          description: "Nomor Pokok Satuan Pendidikan (8 digit angka).",
                          example: "20101234",
                        },
                        fotoProfile: { type: "string", nullable: true },
                        logo_sekolah: { type: "string", nullable: true },
                        logoPemda: { type: "string", nullable: true },
                        logoGaruda: {
                          type: "string",
                          description:
                            "URL atau Base64 Data URL logo Garuda Pancasila. Mengembalikan aset default backend jika belum di-custom.",
                        },
                        logoTutWuriHandayani: {
                          type: "string",
                          description:
                            "URL atau Base64 Data URL logo Tut Wuri Handayani. Mengembalikan aset default backend jika belum di-custom.",
                        },
                        nomenklaturKementerian: {
                          type: "string",
                          description:
                            "Teks nomenklatur kementerian di bawah lambang Garuda. Default: KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA.",
                        },
                        visi: { type: "string", nullable: true },
                        misi: {
                          oneOf: [
                            { type: "string" },
                            { type: "array", items: { type: "string" } },
                          ],
                          nullable: true,
                        },
                        kopBaris1: { type: "string", nullable: true },
                        kopBaris2: { type: "string", nullable: true },
                        alamatLengkap: { type: "string", nullable: true },
                        teleponEmailKop: { type: "string", nullable: true },
                        updatedBy: { type: "string", nullable: true },
                        createdAt: { type: "string", format: "date-time", nullable: true },
                        updatedAt: { type: "string", format: "date-time", nullable: true },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Simpan / perbarui profil, NPSN, kop surat, dan identitas cetak sekolah",
        description:
          "Memerlukan Bearer token `super_service` atau token tenant dengan role `admin` / `principal`. Minimal salah satu field profil/identitas wajib diisi. Isi `null` atau string kosong pada `logoGaruda`, `logoTutWuriHandayani`, atau `nomenklaturKementerian` untuk mereset ke nilai default backend.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                  npsn: {
                    type: "string",
                    pattern: "^\\d{8}$",
                    description: "Nomor Pokok Satuan Pendidikan / Sekolah Nasional (tepat 8 digit angka).",
                    example: "20101234",
                  },
                  visi: { type: "string", maxLength: 5000 },
                  misi: {
                    oneOf: [
                      { type: "string", maxLength: 5000 },
                      {
                        type: "array",
                        maxItems: 50,
                        items: { type: "string", minLength: 1, maxLength: 1000 },
                      },
                    ],
                  },
                  kopBaris1: { type: "string", maxLength: 200 },
                  kopBaris2: { type: "string", maxLength: 200 },
                  alamatLengkap: { type: "string", maxLength: 500 },
                  teleponEmailKop: { type: "string", maxLength: 200 },
                  logoGaruda: {
                    type: "string",
                    nullable: true,
                    maxLength: 5000000,
                    description: "URL atau Base64 Data URL logo Garuda Pancasila (opsional, null untuk reset ke default).",
                  },
                  logoTutWuriHandayani: {
                    type: "string",
                    nullable: true,
                    maxLength: 5000000,
                    description: "URL atau Base64 Data URL logo Tut Wuri Handayani (opsional, null untuk reset ke default).",
                  },
                  nomenklaturKementerian: {
                    type: "string",
                    nullable: true,
                    maxLength: 300,
                    description: "Teks nomenklatur kementerian (opsional, null untuk reset ke default).",
                    example: "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Profil sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Perbarui parsial profil, NPSN, kop surat, dan identitas cetak sekolah",
        description: "Alias `PUT /api/v1/{schoolSlug}/school-profile`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {
                  npsn: {
                    type: "string",
                    pattern: "^\\d{8}$",
                    description: "Nomor Pokok Satuan Pendidikan / Sekolah Nasional (tepat 8 digit angka).",
                    example: "20101234",
                  },
                  visi: { type: "string", maxLength: 5000 },
                  misi: {
                    oneOf: [
                      { type: "string", maxLength: 5000 },
                      {
                        type: "array",
                        maxItems: 50,
                        items: { type: "string", minLength: 1, maxLength: 1000 },
                      },
                    ],
                  },
                  kopBaris1: { type: "string", maxLength: 200 },
                  kopBaris2: { type: "string", maxLength: 200 },
                  alamatLengkap: { type: "string", maxLength: 500 },
                  teleponEmailKop: { type: "string", maxLength: 200 },
                  logoGaruda: { type: "string", nullable: true, maxLength: 5000000 },
                  logoTutWuriHandayani: { type: "string", nullable: true, maxLength: 5000000 },
                  nomenklaturKementerian: { type: "string", nullable: true, maxLength: 300 },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Profil sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile/foto": {
      post: {
        tags: ["School Profile"],
        summary: "Unggah foto profil sekolah",
        description:
          "Memerlukan Bearer token `super_service`. Upload `multipart/form-data` pada field `fotoProfile` atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB). Disimpan sebagai Data URL base64.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  fotoProfile: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Foto profil sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Unggah / ganti foto profil sekolah (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/foto`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  fotoProfile: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Foto profil sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Unggah / ganti foto profil sekolah (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/foto`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  fotoProfile: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Foto profil sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile/logo": {
      post: {
        tags: ["School Profile"],
        summary: "Unggah logo sekolah (logo_sekolah)",
        description:
          "Memerlukan Bearer token `super_service`. Upload `multipart/form-data` pada field `logo_sekolah`, `logo`, atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB). Disimpan sebagai Data URL base64 di field `logo_sekolah`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  logo_sekolah: { type: "string", format: "binary" },
                  logo: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logo sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo sekolah (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo sekolah (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo sekolah berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile/logo-pemda": {
      post: {
        tags: ["School Profile"],
        summary: "Unggah logo pemda untuk kop surat (logoPemda)",
        description:
          "Memerlukan Bearer token `super_service`. Upload `multipart/form-data` pada field `logoPemda`, `logo_pemda`, atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB). Disimpan sebagai Data URL base64 di field `logoPemda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  logoPemda: { type: "string", format: "binary" },
                  logo_pemda: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logo pemda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo pemda (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-pemda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo pemda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo pemda (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-pemda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo pemda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile/logo-garuda": {
      post: {
        tags: ["School Profile"],
        summary: "Unggah logo Garuda Pancasila untuk blangko Ijazah (logoGaruda)",
        description:
          "Memerlukan Bearer token `super_service` atau token tenant role `admin` / `principal`. Upload `multipart/form-data` pada field `logoGaruda`, `logo_garuda`, atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB; disarankan PNG transparan min. 512x512 px). Disimpan sebagai Data URL base64 di field `logoGaruda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  logoGaruda: { type: "string", format: "binary" },
                  logo_garuda: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logo Garuda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo Garuda (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-garuda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo Garuda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo Garuda (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-garuda`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo Garuda berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/school-profile/logo-tut-wuri": {
      post: {
        tags: ["School Profile"],
        summary: "Unggah logo Tut Wuri Handayani untuk watermark Ijazah/SKL/Rapor (logoTutWuriHandayani)",
        description:
          "Memerlukan Bearer token `super_service` atau token tenant role `admin` / `principal`. Upload `multipart/form-data` pada field `logoTutWuriHandayani`, `logo_tut_wuri_handayani`, atau `file` (`.jpg`, `.jpeg`, `.png`, `.webp`, maks 2 MB; disarankan PNG transparan min. 512x512 px). Disimpan sebagai Data URL base64 di field `logoTutWuriHandayani`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  logoTutWuriHandayani: { type: "string", format: "binary" },
                  logo_tut_wuri_handayani: { type: "string", format: "binary" },
                  file: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Logo Tut Wuri Handayani berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo Tut Wuri Handayani (PUT)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-tut-wuri`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo Tut Wuri Handayani berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      patch: {
        tags: ["School Profile"],
        summary: "Unggah / ganti logo Tut Wuri Handayani (PATCH)",
        description: "Alias `POST /api/v1/{schoolSlug}/school-profile/logo-tut-wuri`.",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Logo Tut Wuri Handayani berhasil diperbarui" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/notifications": {
      get: {
        tags: ["Notifications"],
        summary: "List notifikasi in-app milik user yang sedang login",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
          {
            name: "unreadOnly",
            in: "query",
            schema: { type: "string", enum: ["true", "false"] },
          },
        ],
        responses: {
          "200": { description: "Daftar notifikasi user" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/notifications/unread-count": {
      get: {
        tags: ["Notifications"],
        summary: "Jumlah notifikasi yang belum dibaca",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Jumlah notifikasi unread" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/notifications/read-all": {
      patch: {
        tags: ["Notifications"],
        summary: "Tandai seluruh notifikasi sebagai sudah dibaca",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Seluruh notifikasi ditandai sudah dibaca" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/notifications/{id}/read": {
      patch: {
        tags: ["Notifications"],
        summary: "Tandai satu notifikasi sebagai sudah dibaca",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Notifikasi ditandai sudah dibaca" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/public/school-profile": {
      get: {
        tags: ["Public"],
        summary: "Ambil profil & kop publik sekolah tanpa login",
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Profil publik sekolah (schoolName, logo_sekolah, kop, visi, misi)" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/schedule-settings": {
      get: {
        tags: ["Schedule Settings"],
        summary: "Ambil konfigurasi hari aktif & slot jam pelajaran/istirahat",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Konfigurasi jadwal sekolah (atau default jika belum diatur)" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
      put: {
        tags: ["Schedule Settings"],
        summary: "Simpan/perbarui konfigurasi hari aktif & slot jam pelajaran/istirahat (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Konfigurasi jadwal berhasil disimpan" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/rooms": {
      get: {
        tags: ["Rooms"],
        summary: "List master ruang",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
        ],
        responses: {
          "200": { description: "Daftar ruang" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
      post: {
        tags: ["Rooms"],
        summary: "Tambah master ruang (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "201": { description: "Ruang berhasil dibuat" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": { description: "Nama ruang sudah terdaftar" },
        },
      },
    },
    "/api/v1/{schoolSlug}/rooms/{id}": {
      patch: {
        tags: ["Rooms"],
        summary: "Ubah data ruang (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Ruang berhasil diperbarui" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      delete: {
        tags: ["Rooms"],
        summary: "Hapus ruang (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Ruang berhasil dihapus" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/schedules/bulk": {
      post: {
        tags: ["Schedules"],
        summary: "Buat atau salin jadwal massal (partial success)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Ringkasan created, failed, dan summary" },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/attendances/export": {
      get: {
        tags: ["Attendances"],
        summary: "Ekspor rekap absensi ke file XLSX atau CSV",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          {
            name: "format",
            in: "query",
            schema: { type: "string", enum: ["xlsx", "csv"], default: "xlsx" },
          },
        ],
        responses: {
          "200": { description: "File binary XLSX/CSV" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/promotions/batch": {
      post: {
        tags: ["Promotions"],
        summary: "Eksekusi kenaikan kelas & kelulusan massal (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "200": { description: "Ringkasan processed, failed, dan summary" },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/student-mutations": {
      get: {
        tags: ["Student Mutations"],
        summary: "List arsip mutasi siswa",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
        ],
        responses: {
          "200": { description: "Daftar mutasi siswa" },
        },
      },
      post: {
        tags: ["Student Mutations"],
        summary: "Catat mutasi siswa baru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "201": { description: "Mutasi siswa berhasil dicatat" },
        },
      },
    },
    "/api/v1/{schoolSlug}/student-mutations/{id}": {
      patch: {
        tags: ["Student Mutations"],
        summary: "Ubah arsip mutasi siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Mutasi siswa diperbarui" },
        },
      },
      delete: {
        tags: ["Student Mutations"],
        summary: "Hapus arsip mutasi siswa (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Mutasi siswa dihapus" },
        },
      },
    },
    "/api/v1/{schoolSlug}/student-mutations/{id}/status": {
      patch: {
        tags: ["Student Mutations"],
        summary: "Ubah status mutasi siswa (admin)",
        description: "Saat `status === 'approved'`, otomatis menyinkronkan `students`/`users` (`keluar` -> inactive, `masuk` -> active) dan `enrollments` (`masuk`/`pindah_kelas`).",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: {
                  status: { type: "string", enum: ["draft", "pending", "approved", "rejected"] },
                  letterNumber: { type: "string", nullable: true },
                  notes: { type: "string", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Status mutasi siswa diperbarui" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/student-mutations/{id}/print": {
      get: {
        tags: ["Student Mutations"],
        summary: "Data cetak surat mutasi siswa A4 (admin, principal)",
        description: "Mengembalikan detail mutasi ditambah objek `school` (kop surat & logo) dan `administration` (nama & NIP kepala sekolah).",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Payload JSON siap cetak surat mutasi" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/v1/{schoolSlug}/expenses": {
      get: {
        tags: ["Expenses"],
        summary: "List pengeluaran operasional sekolah",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/PageQuery" },
          { $ref: "#/components/parameters/LimitQuery" },
        ],
        responses: {
          "200": { description: "Daftar pengeluaran sekolah" },
        },
      },
      post: {
        tags: ["Expenses"],
        summary: "Catat pengeluaran operasional baru (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/SchoolSlug" }],
        responses: {
          "201": { description: "Pengeluaran berhasil dicatat" },
        },
      },
    },
    "/api/v1/{schoolSlug}/expenses/{id}": {
      get: {
        tags: ["Expenses"],
        summary: "Detail pengeluaran operasional sekolah",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Detail pengeluaran" },
        },
      },
      patch: {
        tags: ["Expenses"],
        summary: "Ubah pengeluaran operasional (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Pengeluaran diperbarui" },
        },
      },
      delete: {
        tags: ["Expenses"],
        summary: "Hapus pengeluaran operasional (admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/SchoolSlug" },
          { $ref: "#/components/parameters/ResourceId" },
        ],
        responses: {
          "200": { description: "Pengeluaran dihapus" },
        },
      },
    },
  },
};
