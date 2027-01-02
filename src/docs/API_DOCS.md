# API Documentation — Multi-Tenant School Platform (SIMS)

> **Status:** `READY`  
> **Terakhir diperbarui:** 2027-01-01  
> **Base Path:** `/api/v1/:schoolSlug` (dan `/api/v1/super-service/auth` untuk autentikasi `super_service`)  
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
- Role yang tersedia: `admin`, `principal`, `teacher`, `student`, serta `super_service` (autentikasi lintas tenant via `/api/v1/super-service/auth` untuk mengelola profil sekolah).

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
| `POST` | `/auth/forgot-password` | Publik (`admin`, `principal`, `teacher`) | Reset password akun menggunakan `securityPin` (`403` untuk role `student`) |
| `POST` | `/auth/first-login-change` | Login (semua role) | Ganti password pertama kali (`mustSetPassword`) |
| `POST` | `/auth/security-pin` | `admin`, `principal`, `teacher` | Atur / perbarui `securityPin` untuk lupa password |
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
| `GET` | `/students/:id` | `admin`, `teacher` | Detail siswa |
| `PATCH` | `/students/:id` | `admin` | Ubah data & biodata siswa |
| `POST` | `/students/:id/photo` | `admin`, `student` | Upload pas foto siswa (`multipart/form-data`, field `pasFoto` / `photo` / `foto` / `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB), disimpan sebagai Data URL base64 di `pasFoto` (alias: `PUT`/`PATCH` & `/students/:id/pas-foto`). Role `student` hanya dapat mengunggah pas foto miliknya sendiri. |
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
| `POST` | `/accounts/admin` | `super_service` | Tambah akun TU admin (`role: "admin"`) untuk sekolah berdasarkan `:schoolSlug` |
| `GET` | `/accounts` | `admin` | List akun user |
| `POST` | `/accounts/bulk` | `admin` | Aksi massal akun (`activate`, `deactivate`, `revoke_tokens`) |
| `PATCH` | `/accounts/:id` | `admin` | Ubah status / data akun |
| `DELETE` | `/accounts/:id` | `admin` | Hapus permanen (*hard delete*) akun user & `auth_tokens` miliknya (ditolak `400 CANNOT_DELETE_SELF` jika menghapus akun sendiri) |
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
| `GET` | `/schedules` | `admin`, `principal`, `teacher`, `student` | Query: `page`, `limit`, `academicYearId`, `semester`, `classId`, `subjectId`, `teacherId`, `roomId`, `room`, `day`, `search`. `teacher` hanya melihat jadwalnya sendiri; `student` hanya jadwal kelasnya dari `enrollments`. |
| `POST` | `/schedules` | `admin` | Wajib `academicYearId`, `semester`, `classId`, `subjectId`, `teacherId`, `day`, `startTime`, `endTime` (`endTime > startTime`), opsional `roomId` & `room`. Divalidasi terhadap `schedule-settings` (hari aktif & tidak bertumpuk slot istirahat) dan ditolak `409` jika bentrok kelas, guru, atau ruang di hari/tahun/semester yang sama. |
| `POST` | `/schedules/bulk` | `admin` | Buat/salin jadwal massal (`items: [...]`, maks 200 item). Mengembalikan laporan *partial success* (`created`, `failed`, `summary`). |
| `PATCH` | `/schedules/:id` | `admin` | Ubah jadwal (termasuk `roomId`/`room`); tetap validasi `schedule-settings` & cek bentrok `409` (kecuali dirinya sendiri). |
| `DELETE` | `/schedules/:id` | `admin` | Hapus jadwal. |

### 9b. Schedule Settings (`/schedule-settings`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/schedule-settings` | `admin`, `principal`, `teacher`, `student` | Ambil konfigurasi `activeDays` dan `slots` jam pelajaran/istirahat. Jika belum disimpan, mengembalikan default `activeDays: ["senin", ..., "sabtu"]`, `slots: []`, `isDefault: true`. |
| `PUT` | `/schedule-settings` | `admin` | Simpan/perbarui `activeDays` (tanpa duplikat) dan `slots` (`label`, `startTime`, `endTime`, `isBreak`). Menolak `400 SLOT_OVERLAP` jika ada slot bertumpuk. |

### 9c. Rooms (`/rooms`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/rooms` | `admin`, `principal`, `teacher`, `student` | List master ruang (`page`, `limit`, `type`: `kelas`\|`lab`\|`lapangan`\|`aula`\|`lainnya`, `isActive`, `search`). |
| `POST` | `/rooms` | `admin` | Tambah master ruang (`name`, opsional `code`, `capacity`, `type`, `isActive`). Menolak `409 ROOM_ALREADY_EXISTS` jika nama duplikat. |
| `PATCH` | `/rooms/:id` | `admin` | Ubah data ruang. |
| `DELETE` | `/rooms/:id` | `admin` | Hapus ruang. |

### 10. Attendances (`/attendances`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/attendances` | `admin`, `principal`, `teacher`, `student` | Query: `page`, `limit`, `classId`, `studentId`, `date`, `startDate`, `endDate`, `status`. Semua `teacher` (termasuk non-wali kelas) dapat mengakses dan memfilter `classId`/`studentId` seperti `admin`/`principal`; `student` hanya miliknya sendiri. |
| `GET` | `/attendances/export` | `admin`, `principal`, `teacher` | Ekspor rekap absensi ke file binary `.xlsx` atau `.csv` (`?format=xlsx\|csv`, default `xlsx`). Filter opsional: `classId`, `academicYearId`, `semester`, `date`, `startDate`, `endDate`, `status`. `teacher` hanya kelas yang ia walikan. |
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
| `POST` | `/report-cards/homeroom/validate` | `teacher` (wali kelas) | Wali kelas memvalidasi nilai mapel yang masuk (`classId`, opsional `academicYearId`, `semester`, `studentNotes`). Tiap item `studentNotes` mendukung `homeroomNotes`, `promotionDecision` (`naik_kelas`, `tinggal_kelas`, `lulus`, `tidak_lulus`), dan `promotedToGrade` (opsional override saat `naik_kelas`; jika kosong otomatis +1 dari `class.grade`). Menghitung rekap absensi otomatis (`hadir`, `izin`, `sakit`, `alpa`) dan membuat E-Rapor berstatus `validated`. |
| `POST` | `/report-cards/homeroom/forward-to-tu` | `teacher` (wali kelas) | Wali kelas meneruskan E-Rapor kelas berstatus `validated` ke TU (`forwarded_to_tu`). |
| `POST` | `/report-cards/notify-homeroom` | `admin`, `principal`, `teacher` | Kirim notifikasi in-app (dan email via Resend jika `RESEND_API_KEY` aktif) ke wali kelas untuk pengajuan/pengingat validasi E-Rapor (`classId`, opsional `academicYearId`, `semester`, `subjectId`, `message`). Alias: `/report-card/notify-homeroom`. |
| `GET` | `/report-cards/settings` | `admin`, `principal`, `teacher` | Ambil pengaturan rapor sekolah: mode aktif dasbor TU (`raporMode`: `semester` \| `promotion`, default `semester`) dan administrasi pengesahan rapor (tempat/tanggal pengesahan, jabatan, nama, NIP, dan TTD kepala sekolah). |
| `PUT` | `/report-cards/settings` | `admin`, `principal` | Simpan/perbarui pengaturan rapor sekolah (`raporMode` global per sekolah dan/atau administrasi pengesahan rapor). |
| `GET` | `/report-cards` | `admin` (TU), `principal`, `teacher` | List E-Rapor (termasuk `promotionDecision` & `promotedToGrade` yang bersifat *read-only* di TU). Query: `page`, `limit`, `classId`, `academicYearId`, `semester`, `status` (`validated`, `forwarded_to_tu`, `published`), `studentId`, `search`. `teacher` hanya melihat kelas wali-nya. |
| `GET` | `/report-cards/my` | `student` | Siswa melihat daftar E-Rapor miliknya yang sudah berstatus `published` (termasuk `promotionDecision` & `promotedToGrade`). Query: `academicYearId`, `semester`. |
| `GET` | `/report-cards/:id` | `admin`, `principal`, `teacher`, `student` | Detail E-Rapor per ID beserta `promotionDecision` & `promotedToGrade` (`student` hanya miliknya yang berstatus `published`; `teacher` hanya kelas wali-nya; TU hanya *read-only*). `promotedToGrade` bernilai tingkat tujuan saat `naik_kelas` (override wali kelas atau otomatis +1 dari `class.grade` angka `"1"`–`"11"` / Romawi `"I"`–`"XI"`), dan `null` jika bukan `naik_kelas`. |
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
| `GET` | `/announcements` | Login (semua role) | Query: `page`, `limit`, `targetRole` (khusus `admin`/`principal`), `classId`, `search`. Mengembalikan `status` (`draft`\|`published`\|`archived`, default `published`) dan `readCount`. `teacher` melihat pengumuman untuk `teacher` atau yang dibuatnya sendiri (`createdBy`). `student` hanya melihat pengumuman global `student` atau yang menargetkan kelas aktifnya. |
| `GET` | `/announcements/targets` | `admin`, `principal`, `teacher` | Mengembalikan daftar kelas tujuan yang diizinkan pada tahun ajaran aktif (`homeroomClass`, `taughtClasses`, `allowedClasses` dengan flag `isHomeroom`/`isTaught`) untuk dropdown FE. |
| `GET` | `/announcements/:id` | Login (semua role) | Mengembalikan detail satu pengumuman lengkap beserta `targetClasses`, `status`, dan `readCount`. `404 ANNOUNCEMENT_NOT_FOUND` jika tidak ditemukan. |
| `POST` | `/announcements` | `admin`, `principal`, `teacher` | Wajib `title`, `content`, opsional `publishedAt` (ISO datetime). Untuk `teacher`: wajib `targetClassIds` (hanya kelas yang diwalikan atau diampu pada tahun ajaran aktif) dan `targetRoles` otomatis `["student"]`. Untuk `admin`/`principal`: `targetClassIds` opsional; jika diisi tanpa `targetRoles`, default `["student"]`. `createdBy` dari token. |
| `PATCH` | `/announcements/:id` | `admin`, `principal` | Ubah pengumuman (`title`, `content`, `targetRoles`, `targetClassIds`, `publishedAt`). |
| `POST` | `/announcements/:id/publish` | `admin`, `principal` | Mengubah `status` pengumuman menjadi `published` dan memperbarui `publishedAt` ke waktu saat ini. Response: `{ id, status: "published" }`. |
| `POST` | `/announcements/:id/archive` | `admin`, `principal` | Mengubah `status` pengumuman menjadi `archived`. Response: `{ id, status: "archived" }`. |
| `POST` | `/announcements/:id/notify` | `admin`, `principal` | Body opsional: `{ channels: ["in_app" \| "wa" \| "email"] }` (default `["in_app"]`). Kanal `in_app` mengirim dokumen ke koleksi `notifications` (`type: "announcement_notify"`) untuk penerima sesuai `targetRoles`/`targetClassIds`; kanal `wa` & `email` masih stub. Response: `{ announcementId, sentCount, failedCount, channels }`. |
| `DELETE` | `/announcements/:id` | `admin`, `principal` | Hapus pengumuman. |

### 14. Principal Dashboard (`/principal`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/principal/dashboard-summary` | `principal` | Query opsional: `date=YYYY-MM-DD` (default hari ini zona `Asia/Jakarta`). Mengembalikan ringkasan entitas, absensi, jumlah jurnal, rata-rata nilai semester aktif, dan 5 pengumuman terbaru. |

### 15. Student Portal (`/student`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/student/portal` | `student` | Mengambil profil siswa, kelas aktif, jadwal kelas, ringkasan & riwayat absensi, nilai semester aktif, dan pengumuman `student` yang sesuai dengan kelas aktif siswa atau bersifat global (identitas strictly dari token, tanpa param `studentId`). |

### 16. Public Endpoints (`/public`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/public/schedule` | Publik (tanpa login) | Query: `page`, `limit`, `academicYearId`, `semester`, `classId`, `day`. Default tahun ajaran & semester aktif. Menyertakan `roomId`/`room` tanpa data sensitif siswa/guru. |
| `GET` | `/public/school-profile` | Publik (tanpa login) | Mengembalikan `schoolId`, `schoolName`, `npsn`, `fotoProfile`, `logo_sekolah`, `logoPemda`, `logoGaruda`, `logoTutWuriHandayani`, `nomenklaturKementerian`, `visi`, `misi`, `kopBaris1`, `kopBaris2`, `alamatLengkap`, `teleponEmailKop`. |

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

### 18. School Profile (`/school-profile`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/school-profile` | Publik (tanpa login) | Mengambil profil, NPSN, kop surat, & aset cetak sekolah (`npsn`, `fotoProfile`, `logo_sekolah`, `logoPemda`, `logoGaruda`, `logoTutWuriHandayani`, `nomenklaturKementerian`, `visi`, `misi`, `kopBaris1`, `kopBaris2`, `alamatLengkap`, `teleponEmailKop`, `schoolId`, `schoolName`). `logoGaruda`, `logoTutWuriHandayani`, dan `nomenklaturKementerian` memiliki nilai default dari backend. Tidak memerlukan token. |
| `PUT` | `/school-profile` | `super_service`, `admin`, `principal` | Upsert `npsn` (8 digit angka), `visi`, `misi`, `kopBaris1`, `kopBaris2`, `alamatLengkap`, `teleponEmailKop`, `logoGaruda` (URL/Base64/null), `logoTutWuriHandayani` (URL/Base64/null), `nomenklaturKementerian` (string/null). Minimal satu field wajib diisi. Isi `null`/`""` pada logo nasional/nomenklatur untuk reset ke default. |
| `PATCH` | `/school-profile` | `super_service`, `admin`, `principal` | Alias `PUT /school-profile` untuk pembaruan parsial profil / kop surat / identitas cetak. |
| `POST` | `/school-profile/foto` | `super_service`, `admin`, `principal` | Upload foto profil sekolah (`multipart/form-data`, field `fotoProfile` atau `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB), disimpan sebagai Data URL base64. |
| `PUT` | `/school-profile/foto` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/foto`. |
| `PATCH` | `/school-profile/foto` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/foto`. |
| `POST` | `/school-profile/logo` | `super_service`, `admin`, `principal` | Upload logo sekolah (`multipart/form-data`, field `logo_sekolah`, `logo`, atau `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB), disimpan sebagai Data URL base64 di `logo_sekolah`. |
| `PUT` | `/school-profile/logo` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo`. |
| `PATCH` | `/school-profile/logo` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo`. |
| `POST` | `/school-profile/logo-pemda` | `super_service`, `admin`, `principal` | Upload logo pemda untuk kop surat (`multipart/form-data`, field `logoPemda`, `logo_pemda`, atau `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB), disimpan sebagai Data URL base64 di `logoPemda`. |
| `PUT` | `/school-profile/logo-pemda` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-pemda`. |
| `PATCH` | `/school-profile/logo-pemda` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-pemda`. |
| `POST` | `/school-profile/logo-garuda` | `super_service`, `admin`, `principal` | Upload logo Garuda Pancasila untuk Ijazah (`multipart/form-data`, field `logoGaruda`, `logo_garuda`, atau `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB; disarankan PNG transparan min. 512x512 px), disimpan sebagai Data URL base64 di `logoGaruda`. |
| `PUT` | `/school-profile/logo-garuda` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-garuda`. |
| `PATCH` | `/school-profile/logo-garuda` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-garuda`. |
| `POST` | `/school-profile/logo-tut-wuri` | `super_service`, `admin`, `principal` | Upload logo Tut Wuri Handayani untuk watermark Ijazah/SKL/Rapor (`multipart/form-data`, field `logoTutWuriHandayani`, `logo_tut_wuri_handayani`, atau `file`, `.jpg`/`.jpeg`/`.png`/`.webp`, maks 2 MB; disarankan PNG transparan min. 512x512 px), disimpan sebagai Data URL base64 di `logoTutWuriHandayani`. |
| `PUT` | `/school-profile/logo-tut-wuri` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-tut-wuri`. |
| `PATCH` | `/school-profile/logo-tut-wuri` | `super_service`, `admin`, `principal` | Alias `POST /school-profile/logo-tut-wuri`. |

### 19. Notifications (`/notifications`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/notifications` | Login (semua role) | List notifikasi in-app milik user yang sedang login. Query: `page`, `limit`, `unreadOnly` (`"true"` \| `"false"`). |
| `GET` | `/notifications/unread-count` | Login (semua role) | Mengembalikan jumlah notifikasi yang belum dibaca (`{ unreadCount }`). |
| `PATCH` | `/notifications/read-all` | Login (semua role) | Menandai seluruh notifikasi milik user sebagai sudah dibaca (`{ updatedCount }`). |
| `PATCH` | `/notifications/:id/read` | Login (semua role) | Menandai satu notifikasi sebagai sudah dibaca (`isRead: true`, `readAt`). |

### 20. Monitoring Penilaian (`/monitoring`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/monitoring/penilaian` | `admin`, `principal` | Ringkasan monitoring input nilai guru dikelompokkan per kelas & mapel beserta `deadline` & `summary`. Query opsional: `academicYearId`, `semester`. |
| `GET` | `/monitoring/penilaian/classes/:classId/subjects/:subjectId/scores` | `admin`, `principal` | Detail hasil inputan nilai siswa per kelas & mapel (`formativeScore`, `summativeScore`, `examScore`, `finalScore`, `description`). Query opsional: `academicYearId`, `semester`. |
| `POST` | `/monitoring/penilaian/reminders` | `admin`, `principal` | Kirim pengingat in-app (`type: "report_card_notify"`) ke guru mapel (`teacherIds`/`teacherUserIds`) dan wali kelas (`classIds`). |
| `GET` / `PUT` | `/report-cards/settings` | `admin`, `principal` | Menyimpan/mengambil `assessmentDeadline` (`YYYY-MM-DD`, opsional `academicYearId` & `semester` di body `PUT`). |

### 21. Promotions (`/promotions`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `POST` | `/promotions/batch` | `admin` | Eksekusi kenaikan kelas / kelulusan massal (`sourceAcademicYearId`, opsional `targetAcademicYearId`, `defaultGraduationDate`, `items` maks 500 siswa). Untuk `lulus`, otomatis mengisi `students.graduation` (`status: "graduated"`) agar masuk modul `/alumni`. |

### 22. Student Mutations (`/student-mutations`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/student-mutations` | `admin`, `principal` | List arsip mutasi siswa (`page`, `limit`, `studentId`, `academicYearId`, `type`: `masuk`\|`keluar`\|`pindah_kelas`, `startDate`, `endDate`, `search`). Setiap item menyertakan `status` (`draft`\|`pending`\|`approved`\|`rejected`, default `pending`). |
| `GET` | `/student-mutations/:id/print` | `admin`, `principal` | Mengembalikan payload JSON siap cetak surat mutasi A4: detail mutasi ditambah objek `school` (`name`, `npsn`, `logo_sekolah`, `logoPemda`, `kopBaris1`, `kopBaris2`, `alamatLengkap`, `teleponEmailKop`) dan `administration` (`principalName`, `principalNip`). |
| `POST` | `/student-mutations` | `admin` | Catat mutasi siswa (`studentId`, `type`, `mutationDate`, opsional `academicYearId`, `fromClassId`, `toClassId`, `targetSchool`, `originSchool`, `letterNumber`, `reason`, `notes`). Otomatis sinkronkan `status` siswa/akun (`keluar` -> `inactive`, `masuk` -> `active`) dan `enrollments` (`pindah_kelas`/`masuk`). |
| `PATCH` | `/student-mutations/:id/status` | `admin` | Perbarui `status` mutasi (`draft`\|`pending`\|`approved`\|`rejected`), opsional `letterNumber` & `notes`. Saat `status === "approved"`, otomatis menyinkronkan `students`/`users` (`keluar` -> `inactive`, `masuk` -> `active`) dan `enrollments` (`masuk`/`pindah_kelas`). |
| `PATCH` | `/student-mutations/:id` | `admin` | Perbarui metadata mutasi (`mutationDate`, `targetSchool`, `originSchool`, `letterNumber`, `reason`, `notes`). |
| `DELETE` | `/student-mutations/:id` | `admin` | Hapus arsip mutasi siswa. |

### 23. Expenses (`/expenses`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/expenses` | `admin`, `principal` | List pengeluaran operasional sekolah di tenant DB (`page`, `limit`, `category`: `operasional`\|`sarpras`\|`gaji_honor`\|`kegiatan`\|`lainnya`, `startDate`, `endDate`, `search`). |
| `GET` | `/expenses/:id` | `admin`, `principal` | Detail satu pengeluaran. |
| `POST` | `/expenses` | `admin` | Catat pengeluaran operasional baru (`title`, `category`, `amount`, `expenseDate`, opsional `vendor`, `referenceNumber`, `notes`). |
| `PATCH` | `/expenses/:id` | `admin` | Ubah data pengeluaran. |
| `DELETE` | `/expenses/:id` | `admin` | Hapus data pengeluaran. |

---

## Daftar Endpoint — Super Service Auth (`/api/v1/super-service/auth`)

> Endpoint di bawah ini tidak menggunakan `:schoolSlug` (autentikasi terhadap `vendor_admin` di DB admin).

| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `POST` | `/api/v1/super-service/auth/login` | Publik (`super_service` only) | Login dengan `username` atau `email` + `password`; mengembalikan `user` dan `token` JWT. |
| `POST` | `/api/v1/super-service/auth/logout` | Publik / `super_service` | Revoke Bearer token aktif (jika dikirim) dan hapus cookie `token`. |
| `GET` | `/api/v1/super-service/auth/me` | `super_service` | Mengambil profil user `super_service` yang sedang login. |
| `POST` | `/api/v1/super-service/auth/change-password` | `super_service` | Ubah password (`oldPassword`, `newPassword` 6–100 karakter) dan langsung me-revoke token aktif. |
| `GET` | `/api/v1/super-service/schools` | `super_service` | List sekolah dari DB admin beserta `schoolSlug` (query: `page`, `limit`, `search`, `status`, default `status=paid`). |

---

## Catatan Error Code Umum
| HTTP | Code | Keterangan |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload / query / params tidak sesuai skema Zod |
| `400` | `INVALID_JSON` | Format JSON pada request body tidak valid |
| `400` | `INVALID_OBJECT_ID` | Format ObjectId tidak valid |
| `400` | `FILE_REQUIRED` / `INVALID_IMAGE_TYPE` | File gambar wajib diunggah atau format/ukuran tidak valid (maks 2 MB) |
| `400` | `CANNOT_DELETE_SELF` / `INACTIVE_SCHOOL_DAY` / `SCHEDULE_IN_BREAK_SLOT` / `SLOT_OVERLAP` | Menghapus akun sendiri, hari/jam jadwal tidak sesuai `schedule-settings`, atau slot bertumpuk |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_REVOKED` | Token tidak ada / tidak valid / kadaluarsa / sudah logout |
| `403` | `TENANT_MISMATCH` | `schoolId` token tidak cocok dengan `:schoolSlug` |
| `403` | `FORBIDDEN` | Role atau kepemilikan data tidak diizinkan |
| `404` | `TENANT_NOT_FOUND` | Sekolah tidak ditemukan atau tidak aktif |
| `404` | `*_NOT_FOUND` | Resource tidak ditemukan |
| `409` | `SCHEDULE_CONFLICT` | Jadwal bentrok untuk kelas, guru, atau ruang yang sama |
| `409` | `DUPLICATE_JOURNAL` / `DUPLICATE_DATA` | Data melanggar unique constraint |
| `500` | `INTERNAL_SERVER_ERROR` | Kesalahan tak terduga pada server |
