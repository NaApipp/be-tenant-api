# API Documentation — Multi-Tenant School Platform (SIMS)

> **Status:** `READY`  
> **Terakhir diperbarui:** 2026-12-27  
> **Base Path:** `/api/v1/:schoolSlug`  
> **Timezone:** `Asia/Jakarta`  
> **Format Tanggal / Jam:** `YYYY-MM-DD` / `HH:mm`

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
| `POST` | `/auth/first-login-change` | Login (semua role) | Ganti password pertama kali (`mustSetPassword`) |
| `GET` | `/auth/me` | Login (semua role) | Informasi user yang sedang login |

### 1b. Super Service Auth (`/api/v1/super-service/auth` — Non-Tenant)
> Endpoint ini berada di luar prefix `/:schoolSlug`, mengambil data user dari `DB_DASHBOARD_ADMIN` collection `vendor_admin`, dan **hanya mengizinkan user dengan `role: "super_service"`**.

| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `POST` | `/api/v1/super-service/auth/login` | Publik (khusus `super_service`) | Login dengan `username` atau `email` + `password`; mengembalikan `user` dan `token` (`403` jika role bukan `super_service`) |
| `POST` | `/api/v1/super-service/auth/logout` | Publik | Logout dan menghapus cookie `token` |
| `GET` | `/api/v1/super-service/auth/me` | Login (`super_service`) | Mengambil profil user `super_service` dari JWT |
| `POST` | `/api/v1/super-service/auth/change-password` | Login (`super_service`) | Mengubah password akun `vendor_admin` (`oldPassword`, `newPassword` min 6 karakter) |

### 2. Academic Years (`/academic-years`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/academic-years` | `admin` | List tahun ajaran |
| `POST` | `/academic-years` | `admin` | Tambah tahun ajaran |
| `PATCH` | `/academic-years/:id` | `admin` | Ubah tahun ajaran / semester aktif |
| `DELETE` | `/academic-years/:id` | `admin` | Hapus tahun ajaran |

### 3. Subjects (`/subjects`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/subjects` | `admin` | List mata pelajaran |
| `POST` | `/subjects` | `admin` | Tambah mata pelajaran |
| `PATCH` | `/subjects/:id` | `admin` | Ubah mata pelajaran |
| `DELETE` | `/subjects/:id` | `admin` | Hapus mata pelajaran |

### 4. Teachers (`/teachers`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/teachers` | `admin` | List guru |
| `POST` | `/teachers` | `admin` | Tambah guru |
| `GET` | `/teachers/:id` | `admin` | Detail guru |
| `PATCH` | `/teachers/:id` | `admin` | Ubah data guru |
| `DELETE` | `/teachers/:id` | `admin` | Hapus guru |

### 5. Students (`/students`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/students` | `admin` | List siswa |
| `POST` | `/students` | `admin` | Tambah siswa |
| `GET` | `/students/:id` | `admin` | Detail siswa |
| `PATCH` | `/students/:id` | `admin` | Ubah data siswa |
| `DELETE` | `/students/:id` | `admin` | Hapus siswa |

### 6. Classes (`/classes`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/classes` | `admin` | List kelas |
| `POST` | `/classes` | `admin` | Tambah kelas |
| `PATCH` | `/classes/:id` | `admin` | Ubah data kelas |
| `DELETE` | `/classes/:id` | `admin` | Hapus kelas (ditolak jika masih ada siswa terdaftar) |
| `PUT` | `/classes/:id/homeroom` | `admin` | Set / hapus wali kelas (`homeroomTeacherId`) |
| `GET` | `/classes/:id/students` | `admin` | List siswa dalam kelas |
| `POST` | `/classes/:id/students` | `admin` | Daftarkan siswa massal ke kelas (`enrollments`) |

### 7. Accounts (`/accounts`)
| Method | Endpoint | Auth / Role | Keterangan |
|---|---|---|---|
| `GET` | `/accounts` | `admin` | List akun user |
| `POST` | `/accounts/bulk` | `admin` | Aksi massal akun (`activate`, `deactivate`, `revoke_tokens`) |
| `PATCH` | `/accounts/:id` | `admin` | Ubah status / data akun |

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
| `GET` | `/announcements` | Login (semua role) | Query: `page`, `limit`, `targetRole` (khusus `admin`/`principal`), `search`. `teacher`/`student` otomatis difilter berdasarkan `targetRoles`. |
| `POST` | `/announcements` | `admin`, `principal` | Wajib `title`, `content`, `targetRoles`, opsional `publishedAt` (ISO datetime). `createdBy` dari token. |
| `PATCH` | `/announcements/:id` | `admin`, `principal` | Ubah pengumuman. |
| `DELETE` | `/announcements/:id` | `admin`, `principal` | Hapus pengumuman. |

### 14. Principal Dashboard (`/principal`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/principal/dashboard-summary` | `principal` | Query opsional: `date=YYYY-MM-DD` (default hari ini zona `Asia/Jakarta`). Mengembalikan ringkasan entitas, absensi, jumlah jurnal, rata-rata nilai semester aktif, dan 5 pengumuman terbaru. |

### 15. Student Portal (`/student`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/student/portal` | `student` | Mengambil profil siswa, kelas aktif, jadwal kelas, ringkasan & riwayat absensi, nilai semester aktif, dan pengumuman `student` (identitas strictly dari token, tanpa param `studentId`). |

### 16. Public Schedule (`/public`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/public/schedule` | Publik (tanpa login) | Query: `page`, `limit`, `academicYearId`, `semester`, `classId`, `day`. Default tahun ajaran & semester aktif. **Tidak memuat** data siswa, NIP, email, tanggal lahir, atau ID akun. |

### 17. School Profile (`/school-profile`)
| Method | Endpoint | Auth / Role | Query / Aturan Penting |
|---|---|---|---|
| `GET` | `/school-profile` | `super_service` | Mengambil data `school_profile` (termasuk `fotoProfile`, `visi`, `misi`) dari DB tenant sekolah `:schoolSlug`. |
| `PUT` / `PATCH` | `/school-profile` | `super_service` | Simpan/perbarui `visi` (string) dan/atau `misi` (string atau array of string) pada collection `school_profile`. |
| `POST` / `PUT` / `PATCH` | `/school-profile/foto` | `super_service` | Upload file gambar (`multipart/form-data`, field `fotoProfile` atau `file`, maks 2 MB, `.jpg`/`.jpeg`/`.png`/`.webp`), disimpan sebagai Base64 Data URL pada field `fotoProfile` di collection `school_profile`. |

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
