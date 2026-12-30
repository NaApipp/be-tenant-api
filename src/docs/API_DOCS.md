# API Documentation — Multi-Tenant School Platform (SIMS)

> **Status:** `READY`  
> **Terakhir diperbarui:** 2026-12-29  
> **Base Path:** `/api/v1/:schoolSlug`  
> **Timezone:** `Asia/Jakarta`  
> **Format Tanggal / Jam:** `YYYY-MM-DD` / `HH:mm`  
> **Detail Request & Response JSON:** Lihat [FE_INTEGRATION_API.md](./FE_INTEGRATION_API.md) untuk contoh lengkap payload request, query params, response, dan error code setiap endpoint.

---

## Ringkasan Konvensi

### Autentikasi & Isolasi Tenant
- Header untuk endpoint yang membutuhkan login:
  ```http
  Authorization: Bearer <accessToken>
  ```
- `:schoolSlug` menentukan sekolah aktif (`status: "paid"` berdasarkan field `name` di DB admin) dan database tenant sekolah (`school.dbName` atau fallback `sims_<schoolId>`).
- `schoolId` di dalam JWT **wajib sama** dengan sekolah dari `:schoolSlug` (jika tidak → `403 TENANT_MISMATCH`).
- Role yang tersedia: `admin`, `principal`, `teacher`, `student`.

### Format Response
**Sukses:**
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```
> `meta` hanya disertakan pada endpoint list dengan pagination (`page` min `1`, `limit` min `1` / max `100`).

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Pesan error."
  }
}
```

---

## Daftar Endpoint — Fase 1 (Master & Auth)

### 1. Auth (`/auth`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `POST` | `/auth/login` | Publik | Login user tenant, mengembalikan access & refresh token |
| `POST` | `/auth/refresh` | Publik | Memperbarui access token dengan refresh token |
| `POST` | `/auth/logout` | Publik | Revoke refresh token |
| `POST` | `/auth/forgot-password` | Publik (`admin` only) | Reset password akun `admin` menggunakan `securityPin` (`403` untuk role lain) |
| `POST` | `/auth/first-login-change` | Login (semua role) | Ganti password pertama kali (`mustSetPassword`) |
| `POST` | `/auth/security-pin` | `admin` | Atur / perbarui `securityPin` untuk lupa password akun `admin` |
| `GET` | `/auth/me` | Login (semua role) | Informasi user yang sedang login |

### 2. Academic Years (`/academic-years`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/academic-years` | `admin`, `teacher` | List tahun ajaran (`teacher` default hanya tahun ajaran aktif) |
| `POST` | `/academic-years` | `admin` | Tambah tahun ajaran |
| `PATCH` | `/academic-years/:id` | `admin` | Ubah tahun ajaran / semester aktif |
| `DELETE` | `/academic-years/:id` | `admin` | Hapus tahun ajaran |

### 3. Subjects (`/subjects`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/subjects` | `admin`, `teacher` | List mata pelajaran (`teacher` hanya mapel yang diajar di tahun aktif) |
| `POST` | `/subjects` | `admin` | Tambah mata pelajaran |
| `PATCH` | `/subjects/:id` | `admin` | Ubah mata pelajaran |
| `DELETE` | `/subjects/:id` | `admin` | Hapus mata pelajaran |

### 4. Teachers (`/teachers`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/teachers` | `admin`, `principal` | List guru (query: `page`, `limit`, `search`) |
| `POST` | `/teachers` | `admin` | Tambah guru |
| `GET` | `/teachers/import/template` | `admin` | Download template Excel (`.xlsx`) import guru |
| `POST` | `/teachers/import` | `admin` | Upload Excel/CSV (`multipart/form-data`, field `file`), partial success, maks 500 baris |
| `POST` | `/teachers/bulk` | `admin` | Import massal via JSON `{ teachers: [...] }`, partial success, maks 500 baris |
| `GET` | `/teachers/:id` | `admin`, `principal` | Detail guru |
| `PATCH` | `/teachers/:id` | `admin` | Ubah data guru |
| `DELETE` | `/teachers/:id` | `admin` | Hapus guru |

### 5. Students (`/students`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/students` | `admin` | List siswa |
| `POST` | `/students` | `admin` | Tambah siswa (mendukung biodata lengkap opsional: `birthPlace`, `religion`, `childOrder`, `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`) |
| `GET` | `/students/import/template` | `admin` | Download template Excel (`.xlsx`) import siswa |
| `POST` | `/students/import` | `admin` | Upload Excel/CSV (`multipart/form-data`, field `file`), partial success, maks 500 baris |
| `POST` | `/students/bulk` | `admin` | Import massal via JSON `{ students: [...] }`, partial success, maks 500 baris |
| `GET` | `/students/:id` | `admin` | Detail siswa |
| `PATCH` | `/students/:id` | `admin` | Ubah data & biodata siswa |
| `DELETE` | `/students/:id` | `admin` | Hapus siswa |

### 6. Classes (`/classes`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/classes` | `admin`, `teacher` | List kelas (`teacher` hanya melihat kelas yang diwalikan atau diajar) |
| `POST` | `/classes` | `admin` | Tambah kelas |
| `PATCH` | `/classes/:id` | `admin` | Ubah data kelas |
| `DELETE` | `/classes/:id` | `admin` | Hapus kelas (ditolak jika masih ada siswa terdaftar) |
| `PUT` | `/classes/:id/homeroom` | `admin` | Set / hapus wali kelas (`homeroomTeacherId`) |
| `GET` | `/classes/:id/students` | `admin`, `teacher` | List siswa dalam kelas (`teacher` hanya kelas yang diwalikan atau diajar) |
| `POST` | `/classes/:id/students` | `admin` | Daftarkan siswa massal ke kelas (`enrollments`) |

### 7. Accounts (`/accounts`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/accounts` | `admin` | List akun user |
| `POST` | `/accounts/bulk` | `admin` | Aksi massal akun (`activate`, `deactivate`, `revoke_tokens`) |
| `PATCH` | `/accounts/:id` | `admin` | Ubah status / data akun |
| `POST` | `/accounts/:id/reset-password` | `admin` | Reset password akun ke `tanggal_lahir` (guru/siswa) atau `newPassword` & revoke token |

### 8. Invoices (`/invoices`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/invoices` | `admin` | List invois sekolah (read-only dari DB admin) |
| `GET` | `/invoices/:id` | `admin` | Detail invois sekolah |

---

## Daftar Endpoint — Fase 2 (Akademik)

### 9. Schedules (`/schedules`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/schedules` | `admin`, `principal`, `teacher`, `student` | Query: `page`, `limit`, `academicYearId`, `semester`, `classId`, `subjectId`, `teacherId`, `day`. `teacher` hanya melihat jadwalnya sendiri; `student` hanya jadwal kelasnya dari `enrollments`. |
| `POST` | `/schedules` | `admin` | Wajib `academicYearId`, `semester`, `classId`, `subjectId`, `teacherId`, `day`, `startTime`, `endTime` (`endTime > startTime`). Ditolak `409` jika bentrok kelas atau guru di hari/tahun/semester yang sama. |
| `PATCH` | `/schedules/:id` | `admin` | Ubah jadwal; tetap cek bentrok `409` (kecuali dirinya sendiri). |
| `DELETE` | `/schedules/:id` | `admin` | Hapus jadwal. |

### 10. Attendances (`/attendances`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/attendances` | `admin`, `principal`, `teacher`, `student` | Query: `page`, `limit`, `classId`, `studentId`, `date`, `startDate`, `endDate`, `status`. `teacher` hanya kelas yang ia walikan; `student` hanya miliknya sendiri. |
| `POST` | `/attendances` | `teacher` (wali kelas), `admin` | Input massal harian per kelas (`classId`, `date`, `records: [{ studentId, status }]`). Status: `hadir`, `izin`, `sakit`, `alpa`. Bersifat **upsert** (unik: `studentId + date`). `recordedBy` dari token. |
| `PATCH` | `/attendances/:id` | `teacher` (wali kelas), `admin` | Koreksi `status` satu data absensi. |

### 11. Grades (`/grades`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/grades` | `admin`, `principal`, `teacher`, `student` | Query: `page`, `limit`, `studentId`, `subjectId`, `academicYearId`, `semester`, `type`. `teacher` hanya nilai mapel & kelas yang ia ajar; `student` hanya nilainya sendiri. |
| `POST` | `/grades` | `teacher` | Wajib `studentId`, `subjectId`, `academicYearId`, `semester`, `type` (`tugas`/`uts`/`uas`), `score` (`0–100`). Guru hanya boleh input mapel & kelas sesuai jadwal mengajarnya (`403` jika tidak). |
| `PATCH` | `/grades/:id` | `teacher` | Ubah `type` / `score` (khusus guru pengampu sesuai jadwal). |
| `DELETE` | `/grades/:id` | `teacher` | Hapus nilai (khusus guru pengampu sesuai jadwal). |

### 11b. E-Rapor (`/report-cards`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `POST` | `/report-cards/submit-subject` | `teacher` | Guru mapel kirim nilai mapel ke wali kelas (`classId`, `subjectId`, opsional `academicYearId`, `semester`, `weights`, `descriptions`). Menghitung otomatis nilai akhir & predikat dari `grades` (`tugas`, `uts`, `uas`). |
| `GET` | `/report-cards/homeroom/submissions` | `teacher` (wali kelas) | Wali kelas melihat status pengiriman nilai tiap mapel terjadwal di kelasnya (`pending`, `submitted`, `validated`). Query: `classId`, `academicYearId`, `semester`. |
| `POST` | `/report-cards/homeroom/validate` | `teacher` (wali kelas) | Wali kelas memvalidasi nilai mapel yang masuk (`classId`, opsional `academicYearId`, `semester`, `studentNotes`). Tiap item `studentNotes` mendukung `homeroomNotes` dan `promotionDecision` (`naik_kelas`, `tinggal_kelas`, `lulus`, `tidak_lulus`) opsional. Menghitung rekap absensi otomatis (`hadir`, `izin`, `sakit`, `alpa`) dan membuat E-Rapor berstatus `validated`. |
| `POST` | `/report-cards/homeroom/forward-to-tu` | `teacher` (wali kelas) | Wali kelas meneruskan E-Rapor kelas berstatus `validated` ke TU (`forwarded_to_tu`). |
| `GET` | `/report-cards/settings` | `admin`, `principal`, `teacher` | Ambil pengaturan rapor sekolah: mode aktif dasbor TU (`raporMode`: `semester` \| `promotion`, default `semester`) dan administrasi pengesahan rapor (tempat/tanggal pengesahan, jabatan, nama, NIP, dan TTD kepala sekolah). |
| `PUT` | `/report-cards/settings` | `admin`, `principal` | Simpan/perbarui pengaturan rapor sekolah (`raporMode` global per sekolah dan/atau administrasi pengesahan rapor). |
| `GET` | `/report-cards` | `admin` (TU), `principal`, `teacher` | List E-Rapor (termasuk `promotionDecision` yang bersifat *read-only* di TU). Query: `page`, `limit`, `classId`, `academicYearId`, `semester`, `status` (`validated`, `forwarded_to_tu`, `published`), `studentId`, `search`. `teacher` hanya melihat kelas wali-nya. |
| `GET` | `/report-cards/my` | `student` | Siswa melihat daftar E-Rapor miliknya yang sudah berstatus `published`. Query: `academicYearId`, `semester`. |
| `GET` | `/report-cards/:id` | `admin`, `principal`, `teacher`, `student` | Detail E-Rapor per ID beserta `promotionDecision` (`student` hanya miliknya yang berstatus `published`; `teacher` hanya kelas wali-nya; TU hanya *read-only*). |
| `POST` | `/report-cards/:id/print` | `teacher` (wali kelas) | Wali kelas mencetak E-Rapor siswa (bisa langsung setelah `validate`), menambah `printCount`, mengubah status ke `published`, dan mengembalikan JSON siap cetak lengkap dengan biodata siswa & administrasi pengesahan. |
| `POST` | `/report-cards/class/:classId/print` | `teacher` (wali kelas) | Wali kelas mencetak massal semua E-Rapor dalam kelas yang diampunya. Body opsional: `academicYearId`, `semester`, serta override administrasi pengesahan. |

### 12. Journals (`/journals`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/journals` | `admin`, `principal`, `teacher` | Query: `page`, `limit`, `teacherId`, `scheduleId`, `date`, `startDate`, `endDate`. `teacher` hanya melihat jurnal miliknya sendiri. |
| `POST` | `/journals` | `teacher` | Wajib `scheduleId`, `date`, `topic`, `notes?`. `teacherId` dari token; hanya untuk jadwal milik guru tersebut (`403` jika bukan). Unik per `scheduleId + date` (`409` jika duplikat). |
| `PATCH` | `/journals/:id` | `teacher` | Ubah `topic` / `notes` milik sendiri. |
| `DELETE` | `/journals/:id` | `teacher` | Hapus jurnal milik sendiri. |

### 13. Announcements (`/announcements`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/announcements` | Login (semua role) | Query: `page`, `limit`, `targetRole` (khusus `admin`/`principal`), `classId`, `search`. `teacher` melihat pengumuman untuk `teacher` atau yang dibuatnya sendiri (`createdBy`). `student` hanya melihat pengumuman global `student` atau yang menargetkan kelas aktifnya. |
| `GET` | `/announcements/targets` | `admin`, `principal`, `teacher` | Mengembalikan daftar kelas tujuan yang diizinkan pada tahun ajaran aktif (`homeroomClass`, `taughtClasses`, `allowedClasses` dengan flag `isHomeroom`/`isTaught`) untuk dropdown FE. |
| `POST` | `/announcements` | `admin`, `principal`, `teacher` | Wajib `title`, `content`, opsional `publishedAt` (ISO datetime). Untuk `teacher`: wajib `targetClassIds` (hanya kelas yang diwalikan atau diampu pada tahun ajaran aktif) dan `targetRoles` otomatis `["student"]`. Untuk `admin`/`principal`: `targetClassIds` opsional; jika diisi tanpa `targetRoles`, default `["student"]`. `createdBy` dari token. |
| `PATCH` | `/announcements/:id` | `admin`, `principal` | Ubah pengumuman (`title`, `content`, `targetRoles`, `targetClassIds`, `publishedAt`). |
| `DELETE` | `/announcements/:id` | `admin`, `principal` | Hapus pengumuman. |

### 14. Principal Dashboard (`/principal`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/principal/dashboard-summary` | `principal` | Query opsional: `date=YYYY-MM-DD` (default hari ini zona `Asia/Jakarta`). Mengembalikan ringkasan entitas, absensi, jumlah jurnal, rata-rata nilai semester aktif, dan 5 pengumuman terbaru. |

### 15. Student Portal (`/student`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/student/portal` | `student` | Mengambil profil siswa, kelas aktif, jadwal kelas, ringkasan & riwayat absensi, nilai semester aktif, dan pengumuman `student` yang sesuai dengan kelas aktif siswa atau bersifat global (identitas strictly dari token, tanpa param `studentId`). |

### 16. Public Schedule (`/public`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/public/schedule` | Publik (tanpa login) | Query: `page`, `limit`, `academicYearId`, `semester`, `classId`, `day`. Default tahun ajaran & semester aktif. **Tidak memuat** data siswa, NIP, email, tanggal lahir, atau ID akun. |

### 17. Alumni (`/alumni`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/alumni` | `admin`, `principal` | Query: `page`, `limit`, `academicYearId`, `graduationYear`, `classId`, `search` (nama, NISN, no. ijazah/SKL). |
| `POST` | `/alumni` | `admin` | Meluluskan siswa secara manual (`studentId`, opsional `academicYearId`, `classId`, `graduationDate`, `graduationYear`, `certificateNumber`, `sklNumber`, `notes`). Otomatis mengubah `students.status` & `users.status` menjadi `"inactive"`. |
| `GET` | `/alumni/:studentId` | `admin`, `principal` | Detail arsip kelulusan alumni beserta biodata orang tua/wali & metadata ijazah/SKL. |
| `PATCH` | `/alumni/:studentId` | `admin` | Perbarui metadata kelulusan (`graduationDate`, `graduationYear`, `certificateNumber`, `sklNumber`, `notes`). Menolak duplikat no. ijazah/SKL (`409 DUPLICATE_CERTIFICATE_NUMBER`). |
| `GET` | `/alumni/:studentId/certificate` | `admin`, `principal` | Query: `type` (`skl` default \| `ijazah`). JSON siap cetak SKL/Ijazah lengkap dengan `averageFinalScore` (dari `report_cards` terakhir) dan pengesahan kepala sekolah (`report_card_settings`). |
| `GET` | `/alumni/:studentId/print` | `admin`, `principal` | Query: `type` (`skl` default \| `ijazah`). Pratinjau payload JSON siap cetak SKL/Ijazah (sama dengan `/certificate`, tanpa mencatat audit log). |
| `POST` | `/alumni/:studentId/print` | `admin`, `principal` | Cetak SKL/Ijazah sekaligus mencatat audit log `alumni.print`. Opsional body `{ type: "skl" \| "ijazah" }` atau query `type` (prioritas: `body.type` -> `query.type` -> `"skl"`). |

---

## Catatan Error Code Umum
| HTTP | Code | Keterangan |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload / query / params tidak sesuai skema Zod |
| `400` | `INVALID_JSON` | Format JSON pada request body tidak valid |
| `400` | `INVALID_OBJECT_ID` | Format ObjectId tidak valid |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` | Token tidak ada / tidak valid / kadaluarsa |
| `403` | `TENANT_MISMATCH` | `schoolId` token tidak cocok dengan `:schoolSlug` |
| `403` | `FORBIDDEN` | Role atau kepemilikan data tidak diizinkan |
| `404` | `TENANT_NOT_FOUND` | Sekolah tidak ditemukan atau tidak aktif |
| `404` | `*_NOT_FOUND` | Resource tidak ditemukan |
| `409` | `SCHEDULE_CONFLICT` | Jadwal bentrok untuk kelas atau guru yang sama |
| `409` | `DUPLICATE_JOURNAL` / `DUPLICATE_DATA` | Data melanggar unique constraint |
| `500` | `INTERNAL_SERVER_ERROR` | Kesalahan tak terduga pada server |
