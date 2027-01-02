# Panduan Integrasi Frontend — API Tenant SIMS

Dokumentasi lengkap untuk tim Frontend (React / Vite / Next.js / Vue) dalam mengintegrasikan **Multi-Tenant School Platform (SIMS)** berbasis **REST API**.

---

## 1. Base URL & Multi-Tenant Routing

### Environment URL
| Environment | Base URL |
|---|---|
| Lokal | `http://localhost:3000` |
| Production | URL deployment backend yang aktif |

Contoh `.env` di Frontend:
```env
# Vite
VITE_API_URL=http://localhost:3000

# Next.js
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Health Check
```http
GET /
```
Response `200`:
```json
{
  "message": "API Tenant SIMS Active"
}
```

### Prefix Tenant (`/api/v1/:schoolSlug`)
Seluruh endpoint bisnis berada di bawah prefix:
```text
/api/v1/:schoolSlug
```
- `:schoolSlug` adalah slug atau nama sekolah aktif (berstatus `"paid"` di DB admin), misalnya `sma-testing` untuk sekolah `"SMA TESTING"` (case-insensitive, spasi/underscore/dash dianggap ekuivalen).
- Jika sekolah tidak ditemukan atau belum `"paid"`, backend mengembalikan `404 TENANT_NOT_FOUND`.
- `schoolId` di dalam JWT **harus cocok** dengan sekolah dari `:schoolSlug`; jika tidak cocok akan ditolak dengan `403 TENANT_MISMATCH`.

---

## 2. Konvensi Umum

### Format Data
- **Timezone:** `Asia/Jakarta`
- **Tanggal (`date`, `startDate`, `endDate`):** `YYYY-MM-DD` (contoh: `"2026-12-25"`)
- **Jam (`startTime`, `endTime`):** `HH:mm` format 24 jam `00:00` – `23:59` (contoh: `"07:30"`)
- **Datetime ISO (`publishedAt`):** ISO 8601 dengan offset (contoh: `"2026-12-25T08:00:00+07:00"`)
- **Password / `tanggal_lahir`:** 6 digit angka format `ddmmyy` (contoh: `"150590"`)
- **ID Resource:** MongoDB ObjectId 24 karakter hex (contoh: `"6b2e5bc6507a1a9b1bfe4fa9"`)

### Format Response Sukses
```json
{
  "success": true,
  "data": {}
}
```
Untuk endpoint list dengan pagination, response menyertakan `meta`:
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```
> Parameter pagination standar: `page` (default `1`, min `1`), `limit` (default `20`, min `1`, max `100`).

### Format Response Error
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Pesan error yang bisa ditampilkan ke user."
  }
}
```

---

## 3. Autentikasi & Siklus Token

API menggunakan **JWT Bearer `accessToken`** (short-lived) dan **`refreshToken`** (disimpan di DB tenant dan bisa di-revoke).

### Alur Login & `mustSetPassword`
1. User login via `POST /api/v1/:schoolSlug/auth/login` dengan `identifier` + `password` (`ddmmyy`).
   - `admin` / `principal`: `identifier` (atau `email`)
   - `teacher`: `nip` atau `email`
   - `student`: `nisn`
2. Backend mengembalikan `accessToken`, `refreshToken`, dan objek `user` (termasuk flag `mustSetPassword`).
3. Simpan `accessToken`, `refreshToken`, dan `user` (misalnya di `sessionStorage`, terisolasi per `schoolSlug` jika mendukung multi-tab).
4. **Cek `user.mustSetPassword`**:
   - Jika `true` (biasanya akun guru/siswa yang baru dibuat admin dengan password default `tanggal_lahir`), arahkan user ke halaman **Ganti Password Pertama Kali** (`POST /auth/first-login-change`).
5. Setiap request ke endpoint terproteksi wajib mengirim header:
   ```http
   Authorization: Bearer <accessToken>
   ```
6. Jika `accessToken` expired (`401 INVALID_TOKEN`), panggil `POST /auth/refresh` dengan `refreshToken` untuk mendapatkan `accessToken` baru tanpa memaksa user login ulang. Jika refresh juga gagal (`401`), bersihkan session dan arahkan ke halaman login.
7. Saat user logout, panggil `POST /auth/logout` dengan `{ refreshToken }` untuk me-revoke token di backend, lalu hapus token dari storage FE.

---

## 4. Matriks Hak Akses (Role)

Role yang tersedia: `admin`, `principal`, `teacher`, `student`, plus endpoint `Publik` (tanpa token).

| Modul | Endpoint | `admin` | `principal` | `teacher` | `student` | Publik |
|---|---| :---: | :---: | :---: | :---: | :---: |
| **Auth** | `POST /auth/login`, `/refresh`, `/logout` | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Auth** | `POST /auth/forgot-password`, `/security-pin` | ✅ | ❌ | ❌ | ❌ | ✅ (`admin` only) |
| **Auth** | `POST /auth/first-login-change`, `GET /auth/me` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Academic Years** | `GET /academic-years` | ✅ | ❌ | ✅ (aktif) | ❌ | ❌ |
| **Academic Years** | `POST`, `PATCH`, `DELETE /academic-years` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Subjects** | `GET /subjects` | ✅ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **Subjects** | `POST`, `PATCH`, `DELETE /subjects` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Teachers** | `GET /teachers`, `GET /teachers/:id` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Teachers** | `POST /teachers`, `PATCH`, `DELETE /teachers/:id`, `/teachers/import*`, `/teachers/bulk` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Students** | `GET /students/:id` | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Students** | `GET`, `POST`, `PATCH`, `DELETE /students` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Students** | `POST\|PUT\|PATCH /:id/photo` (alias `/:id/pas-foto`) | ✅ | ❌ | ❌ | ✅ (miliknya) | ❌ |
| **Classes** | `GET /classes`, `GET /classes/:id/students` | ✅ | ❌ | ✅ (wali/yg diajar) | ❌ | ❌ |
| **Classes** | `POST`, `PATCH`, `DELETE /classes`, `PUT /:id/homeroom`, `POST /:id/students` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Accounts** | `POST /accounts/admin` | ❌ | ❌ | ❌ | ❌ | ✅ (`super_service`) |
| **Accounts** | `GET /accounts`, `POST /accounts/bulk`, `PATCH /accounts/:id`, `DELETE /accounts/:id`, `POST /accounts/:id/reset-password` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Invoices** | `GET /invoices`, `GET /invoices/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Expenses** | `GET /expenses`, `GET /expenses/:id` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Expenses** | `POST /expenses`, `PATCH /expenses/:id`, `DELETE /expenses/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Schedule Settings** | `GET /schedule-settings` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Schedule Settings** | `PUT /schedule-settings` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Rooms** | `GET /rooms` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Rooms** | `POST /rooms`, `PATCH /rooms/:id`, `DELETE /rooms/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Schedules** | `GET /schedules` | ✅ (all) | ✅ (all) | ✅ (miliknya) | ✅ (kelasnya) | ❌ |
| **Schedules** | `POST /schedules`, `POST /schedules/bulk`, `PATCH`, `DELETE /schedules` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Attendances** | `GET /attendances` | ✅ (all) | ✅ (all) | ✅ (all) | ✅ (miliknya) | ❌ |
| **Attendances** | `GET /attendances/export` | ✅ (all) | ✅ (all) | ✅ (wali kelas) | ❌ | ❌ |
| **Attendances** | `POST /attendances`, `PATCH /attendances/:id` | ✅ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **Grades** | `GET /grades` | ✅ (all) | ✅ (all) | ✅ (yg diajar) | ✅ (miliknya) | ❌ |
| **Grades** | `POST`, `PATCH`, `DELETE /grades` | ❌ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **E-Rapor** | `POST /report-cards/submit-subject` | ❌ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **E-Rapor** | `GET /homeroom/submissions`, `POST /homeroom/validate`, `POST /homeroom/forward-to-tu` | ❌ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **E-Rapor** | `GET /report-cards`, `GET /report-cards/:id` | ✅ (all) | ✅ (all) | ✅ (wali kelas) | ✅ (`published`) | ❌ |
| **E-Rapor** | `GET /report-cards/my` | ❌ | ❌ | ❌ | ✅ (`published`) | ❌ |
| **E-Rapor** | `GET /report-cards/settings`, `PUT /report-cards/settings` | ✅ (`GET`/`PUT`) | ✅ (`GET`/`PUT`) | ✅ (`GET`) | ❌ | ❌ |
| **E-Rapor** | `POST /report-cards/:id/print`, `POST /report-cards/class/:classId/print` | ❌ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **E-Rapor** | `POST /report-cards/notify-homeroom` (alias `/report-card/notify-homeroom`) | ✅ | ✅ | ✅ (wali/yg diajar) | ❌ | ❌ |
| **Monitoring Penilaian** | `GET /monitoring/penilaian`, `GET /monitoring/penilaian/classes/:classId/subjects/:subjectId/scores`, `POST /monitoring/penilaian/reminders` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Notifications** | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Journals** | `GET /journals` | ✅ (all) | ✅ (all) | ✅ (miliknya) | ❌ | ❌ |
| **Journals** | `POST`, `PATCH`, `DELETE /journals` | ❌ | ❌ | ✅ (miliknya) | ❌ | ❌ |
| **Announcements** | `GET /announcements` | ✅ (all) | ✅ (all) | ✅ (miliknya + `teacher`) | ✅ (global + kelasnya) | ❌ |
| **Announcements** | `GET /announcements/targets` | ✅ | ✅ | ✅ (wali kelas & pengampu) | ❌ | ❌ |
| **Announcements** | `GET /announcements/:id` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Announcements** | `POST /announcements` | ✅ | ✅ | ✅ (kelas yang diwali/diampu) | ❌ | ❌ |
| **Announcements** | `POST /announcements/:id/publish`, `POST /announcements/:id/archive`, `POST /announcements/:id/notify` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Announcements** | `PATCH`, `DELETE /announcements/:id` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Principal** | `GET /principal/dashboard-summary` | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Student Portal** | `GET /student/portal` | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Alumni** | `GET /alumni`, `GET /alumni/:studentId`, `GET /alumni/:studentId/certificate`, `GET\|POST /alumni/:studentId/print` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Alumni** | `POST /alumni`, `PATCH /alumni/:studentId` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Promotions** | `POST /promotions/batch` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Student Mutations** | `GET /student-mutations`, `GET /student-mutations/:id/print` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Student Mutations** | `POST /student-mutations`, `PATCH /student-mutations/:id/status`, `PATCH`, `DELETE /student-mutations/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Public** | `GET /public/schedule`, `GET /public/school-profile`, `GET /school-profile` | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 5. Helper Request Siap Pakai (Fetch & Axios)

### Opsi A — Fetch API dengan Auto-Refresh Token
```ts
const API_URL = import.meta.env.VITE_API_URL;

export function getAuthStorageKey(schoolSlug: string) {
  return `sims_auth_${schoolSlug}`;
}

export function getSession(schoolSlug: string) {
  const raw = sessionStorage.getItem(getAuthStorageKey(schoolSlug));
  return raw ? JSON.parse(raw) : null;
}

export function setSession(schoolSlug: string, data: unknown) {
  sessionStorage.setItem(getAuthStorageKey(schoolSlug), JSON.stringify(data));
}

export function clearSession(schoolSlug: string) {
  sessionStorage.removeItem(getAuthStorageKey(schoolSlug));
}

export async function apiRequest<T = any>(
  schoolSlug: string,
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<{ success: boolean; data: T; meta?: { page: number; limit: number; total: number } }> {
  const session = getSession(schoolSlug);
  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...((options.headers as Record<string, string>) || {}),
    ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
  };

  const res = await fetch(`${API_URL}/api/v1/${schoolSlug}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => null);

  // Auto-refresh jika accessToken expired
  if (res.status === 401 && retry && session?.refreshToken && !path.startsWith("/auth/")) {
    const refreshRes = await fetch(`${API_URL}/api/v1/${schoolSlug}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });

    if (refreshRes.ok) {
      const refreshPayload = await refreshRes.json();
      setSession(schoolSlug, {
        ...session,
        accessToken: refreshPayload.data.accessToken,
      });
      return apiRequest<T>(schoolSlug, path, options, false);
    }

    clearSession(schoolSlug);
  }

  if (!res.ok) {
    const err = new Error(payload?.error?.message || "Request gagal") as Error & {
      status?: number;
      code?: string;
      payload?: unknown;
    };
    err.status = res.status;
    err.code = payload?.error?.code;
    err.payload = payload;
    throw err;
  }

  return payload;
}
```

### Opsi B — Axios Instance dengan Interceptor Auto-Refresh
```ts
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export function createTenantApi(schoolSlug: string) {
  const storageKey = `sims_auth_${schoolSlug}`;
  const api = axios.create({
    baseURL: `${API_URL}/api/v1/${schoolSlug}`,
  });

  api.interceptors.request.use((config) => {
    const raw = sessionStorage.getItem(storageKey);
    const session = raw ? JSON.parse(raw) : null;
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (res) => res,
    async (error) => {
      const original = error.config;
      const raw = sessionStorage.getItem(storageKey);
      const session = raw ? JSON.parse(raw) : null;

      if (
        error.response?.status === 401 &&
        !original._retry &&
        session?.refreshToken &&
        !original.url?.includes("/auth/refresh")
      ) {
        original._retry = true;
        try {
          const { data } = await axios.post(`${API_URL}/api/v1/${schoolSlug}/auth/refresh`, {
            refreshToken: session.refreshToken,
          });
          sessionStorage.setItem(
            storageKey,
            JSON.stringify({ ...session, accessToken: data.data.accessToken })
          );
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          sessionStorage.removeItem(storageKey);
        }
      }
      return Promise.reject(error);
    }
  );

  return api;
}
```

---

## 6. Referensi Endpoint Lengkap

Seluruh path di bawah relatif terhadap `/api/v1/:schoolSlug`.

---

### 6.1 Auth (`/auth`)

#### `POST /auth/login` (Publik)
- **Path Params:** `schoolSlug` (string, min 1)
- **Request Body** (`.strict()`):
  ```json
  {
    "identifier": "admin_testing",
    "password": "010190"
  }
  ```
  - `identifier`: string wajib, 1–150 karakter (`identifier` / `email` / `nip` / `nisn`).
  - `password`: string wajib, 6 digit angka (`ddmmyy`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "<jwt>",
      "refreshToken": "<refresh-token>",
      "schoolName": "SMA TESTING",
      "user": {
        "id": "6b2e5bc5507a1a9b1bfe4fa5",
        "identifier": "admin_testing",
        "email": "admin.testing@sma-testing.sch.id",
        "role": "admin",
        "status": "active",
        "mustSetPassword": false,
        "hasSecurityPin": true,
        "profile": {
          "name": "Admin Sekolah"
        }
      }
    }
  }
  ```
  > Bentuk `user.profile` menyesuaikan role:
  > - `student`: `{ id, nisn, name, gender, status, tanggal_lahir }`
  > - `teacher`: `{ id, nip, name, subjectIds, tanggal_lahir }`
  > - `admin` / `principal`: `{ name }`
- **Error:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `403 ACCOUNT_INACTIVE`

#### `GET /auth/me` (Login: semua role)
- **Header:** `Authorization: Bearer <accessToken>`
- **Path Params:** `schoolSlug`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc5507a1a9b1bfe4fa5",
      "identifier": "admin_testing",
      "email": "admin.testing@sma-testing.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": false,
      "hasSecurityPin": true,
      "schoolName": "SMA TESTING",
      "profile": {
        "name": "Admin Sekolah"
      }
    }
  }
  ```
- **Catatan khusus role `teacher`:** `data.profile` menyertakan status wali kelas pada tahun ajaran yang sedang aktif (`isActive: true`):
  ```json
  "profile": {
    "id": "6b2e5bc5507a1a9b1bfe4fb1",
    "nip": "198501012010011001",
    "name": "Budi Santoso",
    "subjectIds": ["6b2e5bc5507a1a9b1bfe4fc0"],
    "tanggal_lahir": "010185",
    "isHomeroomTeacher": true,
    "homeroomClass": {
      "id": "6b2e5bc5507a1a9b1bfe4fd2",
      "name": "X IPA 1",
      "grade": "10",
      "major": "IPA",
      "academicYearId": "6b2e5bc5507a1a9b1bfe4fa0",
      "academicYear": "2025/2026",
      "activeSemester": "ganjil"
    }
  }
  ```
  Jika guru tidak menjadi wali kelas pada tahun ajaran aktif (atau belum ada tahun ajaran aktif), maka `isHomeroomTeacher: false` dan `homeroomClass: null`.
- **Error:** `401 UNAUTHORIZED` / `INVALID_TOKEN`, `403 TENANT_MISMATCH`, `404 USER_NOT_FOUND`

#### `POST /auth/refresh` (Publik)
- **Request Body** (`.strict()`):
  ```json
  {
    "refreshToken": "<refresh-token>"
  }
  ```
- **Response `200`** (merotasi refresh token):
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "<new-jwt>",
      "refreshToken": "<new-refresh-token>"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 INVALID_REFRESH_TOKEN`, `401 ACCOUNT_INACTIVE`

#### `POST /auth/logout` (Publik)
- **Request Body** (`.strict()`):
  ```json
  {
    "refreshToken": "<refresh-token>"
  }
  ```
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "loggedOut": true
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `POST /auth/first-login-change` (Login: semua role)
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body** (`.strict()`):
  ```json
  {
    "currentPassword": "150590",
    "newPassword": "150591"
  }
  ```
  > Kedua password wajib 6 digit angka format `ddmmyy`. Setelah berhasil, `mustSetPassword` berubah menjadi `false`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "changed": true
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `404 USER_NOT_FOUND`

#### `POST /auth/security-pin` (Login: `admin`, `principal`, `teacher`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body** (`.strict()`):
  ```json
  {
    "currentPassword": "150591",
    "securityPin": "123456"
  }
  ```
  - `currentPassword`: string wajib, 6 digit angka (`ddmmyy`).
  - `securityPin`: string wajib, 4–32 karakter (untuk akun `admin`, `principal`, atau `teacher` guna reset password via `/auth/forgot-password`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "configured": true
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `403 FORBIDDEN` / `ACCOUNT_INACTIVE`, `404 USER_NOT_FOUND`

#### `POST /auth/forgot-password` (Publik — `admin`, `principal`, `teacher`)
- **Request Body** (`.strict()`):
  ```json
  {
    "identifier": "admin_testing",
    "securityPin": "123456",
    "newPassword": "010191"
  }
  ```
  - `identifier`: string wajib, 1–150 karakter (harus milik akun ber-role `admin`, `principal`, atau `teacher`).
  - `securityPin`: string wajib, 4–32 karakter.
  - `newPassword`: string wajib, 6 digit angka (`ddmmyy`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "reset": true
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `400 SECURITY_PIN_NOT_SET`, `401 INVALID_CREDENTIALS`, `403 FORBIDDEN` (jika `student`) / `ACCOUNT_INACTIVE`

---

### 6.2 Academic Years (`/academic-years`)

#### `GET /academic-years` — Role: `admin`, `teacher`
- **Query Params** (`.strict()`):
  - `page` (number, min 1, default `1`), `limit` (number, 1–100, default `20`)
  - `search` (string, opsional, max 100)
  - `isActive` (`"true" | "false"`, opsional; untuk `teacher` jika dikosongkan otomatis difilter `isActive: true`)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil",
        "isActive": true,
        "createdAt": "2026-12-25T12:04:22.400Z",
        "updatedAt": "2026-12-25T12:04:22.400Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`

#### `POST /academic-years` — Role: `admin`
- **Request Body** (`.strict()`):
  ```json
  {
    "year": "2026/2027",
    "activeSemester": "ganjil",
    "isActive": true
  }
  ```
  - `year`: string wajib format `YYYY/YYYY`
  - `activeSemester`: `"ganjil" | "genap"` (opsional, default `"ganjil"`)
  - `isActive`: boolean (opsional, default `false`; jika `true`, tahun ajaran lain otomatis dinonaktifkan)
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc6507a1a9b1bfe4fa9",
      "year": "2026/2027",
      "activeSemester": "ganjil",
      "isActive": true,
      "createdAt": "2026-12-25T12:04:22.400Z",
      "updatedAt": "2026-12-25T12:04:22.400Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `409 ACADEMIC_YEAR_EXISTS`

#### `PATCH /academic-years/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "activeSemester": "genap",
    "isActive": true
  }
  ```
  - Field opsional: `year` (`YYYY/YYYY`), `activeSemester` (`"ganjil" | "genap"`), `isActive` (boolean).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc6507a1a9b1bfe4fa9",
      "year": "2026/2027",
      "activeSemester": "genap",
      "isActive": true,
      "createdAt": "2026-12-25T12:04:22.400Z",
      "updatedAt": "2026-12-26T08:00:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 ACADEMIC_YEAR_NOT_FOUND`, `409 ACADEMIC_YEAR_EXISTS`

#### `DELETE /academic-years/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 ACADEMIC_YEAR_NOT_FOUND`, `409 ACADEMIC_YEAR_ACTIVE` / `ACADEMIC_YEAR_IN_USE`

---

### 6.3 Subjects (`/subjects`)

#### `GET /subjects` — Role: `admin`, `teacher`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100)
- **Aturan Role:** `teacher` hanya melihat mata pelajaran yang diajarnya pada tahun ajaran aktif (berdasarkan `schedules`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc7507a1a9b1bfe4fb0",
        "code": "MTK01",
        "name": "Matematika",
        "createdAt": "2026-12-25T12:05:00.000Z",
        "updatedAt": "2026-12-25T12:05:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `404 TEACHER_NOT_FOUND`

#### `POST /subjects` — Role: `admin`
- **Request Body** (`.strict()`):
  ```json
  {
    "code": "MTK01",
    "name": "Matematika"
  }
  ```
  - `code`: string wajib (1–20 karakter, otomatis uppercase di backend)
  - `name`: string wajib (1–100 karakter)
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc7507a1a9b1bfe4fb0",
      "code": "MTK01",
      "name": "Matematika",
      "createdAt": "2026-12-25T12:05:00.000Z",
      "updatedAt": "2026-12-25T12:05:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `409 SUBJECT_EXISTS`

#### `PATCH /subjects/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "code": "MTK01",
    "name": "Matematika Wajib"
  }
  ```
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc7507a1a9b1bfe4fb0",
      "code": "MTK01",
      "name": "Matematika Wajib",
      "createdAt": "2026-12-25T12:05:00.000Z",
      "updatedAt": "2026-12-26T09:00:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 SUBJECT_NOT_FOUND`, `409 SUBJECT_EXISTS`

#### `DELETE /subjects/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 SUBJECT_NOT_FOUND`, `409 SUBJECT_IN_USE`

---

### 6.4 Teachers (`/teachers`) — Role: `admin` (`GET` juga bisa `principal`)

> Membuat guru otomatis membuat akun login dengan `role: "teacher"`, `mustSetPassword: true`, dan password awal = `tanggal_lahir` (`ddmmyy`).

#### `GET /teachers` — Role: `admin`, `principal`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc7507a1a9b1bfe4fb6",
        "userId": "6b2e5bc7507a1a9b1bfe4fb5",
        "nip": "199001012020011001",
        "email": "guru@sekolah.sch.id",
        "identifier": "199001012020011001",
        "status": "active",
        "name": "Budi Santoso",
        "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
        "tanggal_lahir": "150590",
        "createdAt": "2026-12-25T12:05:00.000Z",
        "updatedAt": "2026-12-25T12:05:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `POST /teachers`
- **Request Body** (`.strict()`):
  ```json
  {
    "nip": "199001012020011001",
    "email": "guru@sekolah.sch.id",
    "name": "Budi Santoso",
    "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
    "tanggal_lahir": "150590"
  }
  ```
  - Wajib minimal `nip` (1–30 karakter) **atau** `email` (max 150 karakter, lowercase) untuk login.
  - `name`: string wajib (1–120 karakter).
  - `subjectIds`: array ObjectId (opsional, default `[]`).
  - `tanggal_lahir`: string wajib 6 digit `ddmmyy`.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc7507a1a9b1bfe4fb6",
      "userId": "6b2e5bc7507a1a9b1bfe4fb5",
      "nip": "199001012020011001",
      "email": "guru@sekolah.sch.id",
      "identifier": "199001012020011001",
      "status": "active",
      "name": "Budi Santoso",
      "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
      "tanggal_lahir": "150590",
      "createdAt": "2026-12-25T12:05:00.000Z",
      "updatedAt": "2026-12-25T12:05:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_SUBJECT_IDS`, `409 NIP_EXISTS` / `ACCOUNT_EXISTS`

#### `GET /teachers/:id` — Role: `admin`, `principal`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:** objek guru (sama seperti item `GET /teachers`).
- **Error:** `400 INVALID_OBJECT_ID`, `404 TEACHER_NOT_FOUND`

#### `PATCH /teachers/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "name": "Budi Santoso, S.Pd",
    "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"]
  }
  ```
  - Field opsional: `nip` (nullable), `email` (nullable), `name`, `subjectIds`, `tanggal_lahir` (`ddmmyy`).
- **Response `200`:** objek guru terbaru.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `MISSING_IDENTIFIER` / `INVALID_SUBJECT_IDS`, `404 TEACHER_NOT_FOUND` / `USER_NOT_FOUND`, `409 NIP_EXISTS`

#### `DELETE /teachers/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 TEACHER_NOT_FOUND`, `409 TEACHER_IN_USE` (jika masih menjadi wali kelas)

#### `GET /teachers/import/template`
- **Response `200`:** file binary `.xlsx`
  - `Content-Type`: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition`: `attachment; filename="template_import_guru.xlsx"`
  - Kolom sheet `Template_Guru`: `nip`, `email`, `name`, `tanggal_lahir`, `subjects`.

#### `POST /teachers/import`
- **Request (`multipart/form-data`):**
  - `file`: file `.xlsx`, `.xls`, atau `.csv` (maks 4 MB, maks 500 baris).
  - Kolom `subjects` dapat diisi kode atau nama mata pelajaran dipisahkan `,` / `;` / `|` (misal `"MTK01, FIS01"`), otomatis dicocokkan ke `subjectIds`.
- **Response `200` (Partial Success):**
  ```json
  {
    "success": true,
    "data": {
      "totalRows": 2,
      "successCount": 1,
      "failedCount": 1,
      "inserted": [
        {
          "id": "6b2e5bc7507a1a9b1bfe4fb6",
          "userId": "6b2e5bc7507a1a9b1bfe4fb5",
          "nip": "199001012020011001",
          "email": "guru@sekolah.sch.id",
          "identifier": "199001012020011001",
          "status": "active",
          "name": "Budi Santoso",
          "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
          "tanggal_lahir": "150590",
          "createdAt": "2026-12-25T12:05:00.000Z",
          "updatedAt": "2026-12-25T12:05:00.000Z"
        }
      ],
      "errors": [
        {
          "row": 3,
          "identifier": "199001012020011002",
          "message": "NIP sudah terdaftar."
        }
      ]
    }
  }
  ```
- **Error:** `400 INVALID_FILE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR` / `FILE_REQUIRED` / `INVALID_EXCEL_FILE` / `EMPTY_EXCEL_FILE` / `EMPTY_EXCEL_DATA` / `TOO_MANY_ROWS`

#### `POST /teachers/bulk`
- **Request Body** (`.strict()`):
  ```json
  {
    "teachers": [
      {
        "nip": "199001012020011001",
        "email": "guru@sekolah.sch.id",
        "name": "Budi Santoso",
        "tanggal_lahir": "150590",
        "subjects": ["MTK01"]
      }
    ]
  }
  ```
  - `teachers`: array (min 1, max 500 item; mendukung `subjectIds` maupun `subjects` berupa kode/nama mapel).
- **Response `200`:** format sama dengan `POST /teachers/import`.
- **Error:** `400 VALIDATION_ERROR`

---

### 6.5 Students (`/students`) — Role: `admin`

> Membuat siswa otomatis membuat akun login dengan `role: "student"`, `identifier = nisn`, `mustSetPassword: true`, dan password awal = `tanggal_lahir` (`ddmmyy`).

#### `GET /students`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100), `status` (`"active" | "inactive"`, opsional)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "userId": "6b2e5bc9507a1a9b1bfe4fbd",
        "nisn": "9900112201",
        "name": "Andi Pratama",
        "gender": "L",
        "status": "active",
        "tanggal_lahir": "101008",
        "birthPlace": "Jakarta",
        "religion": "Islam",
        "childOrder": 1,
        "familyStatus": "Anak Kandung",
        "address": "Jl. Merdeka No. 10",
        "phone": "081234567890",
        "admission": {
          "className": "X IPA 1",
          "acceptedDate": "2026-07-15",
          "semester": "ganjil"
        },
        "previousEducation": {
          "schoolName": "SMPN 1 Jakarta",
          "schoolAddress": "Jl. Pendidikan No. 1",
          "certificateYear": "2026",
          "certificateNumber": "DN-01/SMP/00123",
          "skhunYear": "2026",
          "skhunNumber": "SKHUN-00123"
        },
        "parents": {
          "fatherName": "Ahmad Santoso",
          "motherName": "Siti Aminah",
          "address": "Jl. Merdeka No. 10",
          "phone": "081298765432",
          "fatherOccupation": "Wiraswasta",
          "motherOccupation": "Ibu Rumah Tangga"
        },
        "guardian": null,
        "createdAt": "2026-12-25T12:05:00.000Z",
        "updatedAt": "2026-12-25T12:05:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `POST /students`
- **Request Body** (`.strict()`):
  ```json
  {
    "nisn": "9900112201",
    "name": "Andi Pratama",
    "gender": "L",
    "status": "active",
    "tanggal_lahir": "101008",
    "birthPlace": "Jakarta",
    "religion": "Islam",
    "childOrder": 1,
    "familyStatus": "Anak Kandung",
    "address": "Jl. Merdeka No. 10",
    "phone": "081234567890",
    "admission": {
      "className": "X IPA 1",
      "acceptedDate": "2026-07-15",
      "semester": "ganjil"
    },
    "previousEducation": {
      "schoolName": "SMPN 1 Jakarta",
      "schoolAddress": "Jl. Pendidikan No. 1",
      "certificateYear": "2026",
      "certificateNumber": "DN-01/SMP/00123",
      "skhunYear": "2026",
      "skhunNumber": "SKHUN-00123"
    },
    "parents": {
      "fatherName": "Ahmad Santoso",
      "motherName": "Siti Aminah",
      "address": "Jl. Merdeka No. 10",
      "phone": "081298765432",
      "fatherOccupation": "Wiraswasta",
      "motherOccupation": "Ibu Rumah Tangga"
    },
    "guardian": {
      "name": "",
      "address": "",
      "phone": "",
      "occupation": ""
    }
  }
  ```
  - Field wajib: `nisn` (1–20 karakter), `name` (1–120 karakter), `gender` (`"L" | "P"`), `tanggal_lahir` (6 digit `ddmmyy`).
  - Field opsional: `status` (default `"active"`), `birthPlace`, `religion`, `childOrder` (1–30), `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`.
- **Response `201`:** objek student lengkap (sama seperti item `GET /students`).
- **Error:** `400 VALIDATION_ERROR`, `409 NISN_EXISTS` / `ACCOUNT_EXISTS`

#### `GET /students/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:** detail siswa beserta biodata lengkap.
- **Error:** `400 INVALID_OBJECT_ID`, `404 STUDENT_NOT_FOUND`

#### `PATCH /students/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "name": "Andi Pratama Putra",
    "status": "active",
    "phone": "081234567899"
  }
  ```
  - Field opsional: semua field pada `POST /students` (`nisn`, `name`, `gender`, `status`, `tanggal_lahir`, serta biodata opsional).
- **Response `200`:** objek student terbaru.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 STUDENT_NOT_FOUND`, `409 NISN_EXISTS` / `ACCOUNT_EXISTS`

#### `POST /students/:id/photo`, `PUT /students/:id/photo`, & `PATCH /students/:id/photo` (Alias: `/students/:id/pas-foto`) — Role: `admin`, `student`
- **Deskripsi:** Mengunggah pas foto siswa (`multipart/form-data`). Gambar dikonversi menjadi Data URL base64 (`data:image/...;base64,...`) dan disimpan ke field `pasFoto` pada dokumen siswa. Role `student` hanya dapat mengunggah pas foto untuk profilnya sendiri (`403 FORBIDDEN` jika bukan miliknya).
- **Path Params:** `id` (ObjectId 24 hex)
- **Form Data:**
  - Field file: `pasFoto`, `photo`, `foto`, atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** objek student lengkap (field `pasFoto` berisi Data URL base64 gambar yang diunggah).
- **Error:** `400 INVALID_OBJECT_ID` / `FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 STUDENT_NOT_FOUND`

#### `DELETE /students/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 STUDENT_NOT_FOUND`, `409 STUDENT_IN_USE` (jika siswa masih terdaftar di `enrollments`)

#### `GET /students/import/template`
- **Response `200`:** file binary `.xlsx`
  - `Content-Type`: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition`: `attachment; filename="template_import_siswa.xlsx"`
  - Sheet `Template_Siswa` berisi 30 kolom biodata siswa (identitas, penerimaan, pendidikan sebelumnya, orang tua, dan wali).

#### `POST /students/import`
- **Request (`multipart/form-data`):**
  - `file`: file `.xlsx`, `.xls`, atau `.csv` (maks 4 MB, maks 500 baris).
  - Mendukung `tanggal_lahir` format `ddmmyy`, `YYYY-MM-DD`, maupun `DD/MM/YYYY`, serta `gender` (`L`/`LAKI-LAKI`/`M` → `L`, `P`/`PEREMPUAN`/`F` → `P`).
- **Response `200` (Partial Success):**
  ```json
  {
    "success": true,
    "data": {
      "totalRows": 2,
      "successCount": 1,
      "failedCount": 1,
      "inserted": [ /* array StudentDto */ ],
      "errors": [
        {
          "row": 3,
          "identifier": "9900112202",
          "message": "NISN sudah terdaftar."
        }
      ]
    }
  }
  ```
- **Error:** `400 INVALID_FILE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR` / `FILE_REQUIRED` / `INVALID_EXCEL_FILE` / `EMPTY_EXCEL_FILE` / `EMPTY_EXCEL_DATA` / `TOO_MANY_ROWS`

#### `POST /students/bulk`
- **Request Body** (`.strict()`):
  ```json
  {
    "students": [
      {
        "nisn": "9900112201",
        "name": "Andi Pratama",
        "gender": "L",
        "tanggal_lahir": "101008"
      }
    ]
  }
  ```
  - `students`: array (min 1, max 500 item).
- **Response `200`:** format sama dengan `POST /students/import`.
- **Error:** `400 VALIDATION_ERROR`

---

### 6.6 Classes (`/classes`)

#### `GET /classes` — Role: `admin`, `teacher`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100), `academicYearId` (ObjectId, opsional)
- **Aturan Role:** `teacher` hanya melihat kelas yang ia walikan (`homeroomTeacherId`) atau kelas yang ia ajar sesuai jadwal (`schedules`). Jika `teacher` tidak mengirim `academicYearId`, otomatis memakai tahun ajaran aktif.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X IPA 1",
        "grade": "10",
        "major": "IPA",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "homeroomTeacherId": "6b2e5bc7507a1a9b1bfe4fb6",
        "createdAt": "2026-12-25T12:05:00.000Z",
        "updatedAt": "2026-12-25T12:05:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `404 TEACHER_NOT_FOUND`

#### `POST /classes` — Role: `admin`
- **Request Body** (`.strict()`):
  ```json
  {
    "name": "X IPA 1",
    "grade": "10",
    "major": "IPA",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": null
  }
  ```
  - `name` (1–60), `grade` (1–20), `academicYearId` (ObjectId) wajib; `major` (max 60) & `homeroomTeacherId` (nullable ObjectId) opsional.
- **Response `201`:** objek kelas (sama seperti item `GET /classes`).
- **Error:** `400 VALIDATION_ERROR`, `404 ACADEMIC_YEAR_NOT_FOUND` / `TEACHER_NOT_FOUND`, `409 HOMEROOM_TEACHER_CONFLICT`

#### `PATCH /classes/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "name": "X IPA 1 Unggulan",
    "major": "IPA"
  }
  ```
  - Field opsional: `name`, `grade`, `major` (nullable), `academicYearId`.
- **Response `200`:** objek kelas terbaru.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 CLASS_NOT_FOUND` / `ACADEMIC_YEAR_NOT_FOUND`, `409 CLASS_IN_USE` / `HOMEROOM_TEACHER_CONFLICT`

#### `DELETE /classes/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 CLASS_NOT_FOUND`, `409 CLASS_IN_USE` (jika masih ada siswa terdaftar)

#### `PUT /classes/:id/homeroom` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`):
  ```json
  {
    "homeroomTeacherId": "6b2e5bc7507a1a9b1bfe4fb6"
  }
  ```
  > Isi `"homeroomTeacherId": null` untuk melepas wali kelas. 1 guru maksimal menjadi wali kelas untuk 1 kelas dalam 1 tahun ajaran yang sama.
- **Response `200`:** objek kelas terbaru.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 CLASS_NOT_FOUND` / `TEACHER_NOT_FOUND`, `409 HOMEROOM_TEACHER_CONFLICT`

#### `GET /classes/:id/students` — Role: `admin`, `teacher`
- **Path Params:** `id` (ObjectId 24 hex)
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100)
- **Aturan Role:** `teacher` hanya dapat mengakses kelas yang ia walikan atau ia ajar (`403 FORBIDDEN` jika bukan).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "userId": "6b2e5bc9507a1a9b1bfe4fbd",
        "nisn": "9900112201",
        "name": "Andi Pratama",
        "gender": "L",
        "status": "active",
        "tanggal_lahir": "101008"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
  > Untuk role `teacher`, field `userId` dan `tanggal_lahir` tidak disertakan.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 CLASS_NOT_FOUND` / `TEACHER_NOT_FOUND`

#### `POST /classes/:id/students` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`):
  ```json
  {
    "studentIds": ["6b2e5bc9507a1a9b1bfe4fbe"]
  }
  ```
  - Min 1, max 100 `studentId` per request.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "enrolledCount": 1,
      "studentIds": ["6b2e5bc9507a1a9b1bfe4fbe"]
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `INVALID_STUDENT_IDS`, `404 CLASS_NOT_FOUND`, `409 STUDENT_ALREADY_ENROLLED`

---

### 6.7 Accounts (`/accounts`) — Role: `admin` (kecuali `POST /accounts/admin` untuk `super_service`)

#### `POST /accounts/admin` (Auth: `super_service`)
- **Header:** `Authorization: Bearer <super_service_token>`
- **Path Params:** `schoolSlug`
- **Request Body** (`.strict()`):
  ```json
  {
    "identifier": "tu_sma_testing",
    "name": "Admin TU SMA Testing",
    "email": "tu@smatesting.sch.id",
    "password": "150590",
    "mustSetPassword": true
  }
  ```
  - `identifier`: string wajib (3–100 karakter), unik per sekolah.
  - `name`: string wajib (1–150 karakter).
  - `email`: string opsional format email (max 150 karakter), unik per sekolah.
  - `password`: string wajib, 6 digit angka (`ddmmyy`).
  - `mustSetPassword`: boolean opsional (default `true`).
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc9507a1a9b1bfe4fbd",
      "identifier": "tu_sma_testing",
      "name": "Admin TU SMA Testing",
      "email": "tu@smatesting.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": true,
      "createdAt": "2026-12-31T05:55:00.000Z",
      "updatedAt": "2026-12-31T05:55:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`, `409 IDENTIFIER_EXISTS` / `EMAIL_EXISTS`

#### `GET /accounts`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100), `role` (`admin|principal|teacher|student`), `status` (`active|inactive`)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc9507a1a9b1bfe4fbd",
        "identifier": "9900112201",
        "name": "Andi Pratama",
        "email": null,
        "role": "student",
        "status": "active",
        "mustSetPassword": true,
        "createdAt": "2026-12-25T12:05:00.000Z",
        "updatedAt": "2026-12-25T12:05:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `PATCH /accounts/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "status": "inactive",
    "mustSetPassword": true
  }
  ```
  - Field opsional: `name` (1–150), `status` (`active|inactive`), `role` (`admin|principal|teacher|student`), `email` (nullable), `password` (6 digit `ddmmyy`), `mustSetPassword` (boolean).
- **Response `200`:** objek akun terbaru (sama seperti item `GET /accounts`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `CANNOT_DEACTIVATE_SELF`, `404 ACCOUNT_NOT_FOUND`, `409 EMAIL_EXISTS`

#### `POST /accounts/bulk`
- **Request Body** (`.strict()`):
  ```json
  {
    "ids": ["6b2e5bc9507a1a9b1bfe4fbd"],
    "action": "activate"
  }
  ```
  - `ids`: array string ObjectId 24 hex (wajib, min 1, max 100).
  - `action`: `"activate" | "deactivate" | "revoke_tokens"` (wajib).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "action": "activate",
      "requestedCount": 1,
      "affectedCount": 1
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `CANNOT_DEACTIVATE_SELF`

#### `POST /accounts/:id/reset-password`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (opsional, `.strict()`):
  ```json
  {
    "newPassword": "150590",
    "mustSetPassword": true
  }
  ```
  - `newPassword` (opsional): string 6 digit angka (`ddmmyy`). Jika dikosongkan (`{}`), backend otomatis mereset ke `tanggal_lahir` milik guru/siswa terkait. Untuk akun non-guru/siswa (atau jika tidak punya `tanggal_lahir`), `newPassword` wajib diisi.
  - `mustSetPassword` (opsional): boolean (default `true`).
  - Seluruh refresh token milik user tersebut otomatis di-revoke.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc9507a1a9b1bfe4fbd",
      "identifier": "9900112201",
      "name": "Andi Pratama",
      "email": null,
      "role": "student",
      "status": "active",
      "mustSetPassword": true,
      "createdAt": "2026-12-25T12:05:00.000Z",
      "updatedAt": "2026-12-29T12:25:00.000Z",
      "resetToDefault": true
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `PASSWORD_REQUIRED`, `404 ACCOUNT_NOT_FOUND`

---

### 6.8 Invoices (`/invoices`) — Role: `admin` (Read-Only)

#### `GET /invoices`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `search` (opsional, max 100), `status` (opsional, max 50)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc9507a1a9b1bfe4ff0",
        "schoolId": "6b2d16687d43627f2158a4fe",
        "invoiceNumber": "INV-2026-001",
        "amount": 1500000,
        "status": "paid"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `GET /invoices/:id`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc9507a1a9b1bfe4ff0",
      "schoolId": "6b2d16687d43627f2158a4fe",
      "invoiceNumber": "INV-2026-001",
      "amount": 1500000,
      "status": "paid"
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 INVOICE_NOT_FOUND`

---

### 6.9 Schedules (`/schedules`)

#### `GET /schedules` — Role: `admin`, `principal`, `teacher`, `student`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `academicYearId` (ObjectId, opsional)
  - `semester` (`"ganjil" | "genap"`, opsional)
  - `classId`, `subjectId`, `teacherId` (ObjectId, opsional; untuk `teacher`, `teacherId` otomatis dipaksa ke ID dirinya)
  - `day` (`"senin" | "selasa" | "rabu" | "kamis" | "jumat" | "sabtu"`, opsional)
  - `search` (string, opsional, max 100 — mencari nama/tingkat/jurusan kelas, nama/kode mapel, serta nama/NIP guru)
- **Aturan Role:**
  - `teacher` otomatis hanya melihat jadwal miliknya sendiri.
  - `student` otomatis hanya melihat jadwal kelasnya (berdasarkan `enrollments`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bce507a1a9b1bfe4fda",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "semester": "ganjil",
        "classId": "6b2e5bc9507a1a9b1bfe4fc5",
        "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
        "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
        "day": "senin",
        "startTime": "07:30",
        "endTime": "09:30",
        "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
        "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
        "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
        "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
        "createdAt": "2026-12-25T12:04:30.186Z",
        "updatedAt": "2026-12-25T12:04:30.780Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `STUDENT_NOT_FOUND`

#### `POST /schedules` — Role: `admin`
- **Request Body** (`.strict()`):
  ```json
  {
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "day": "senin",
    "startTime": "07:30",
    "endTime": "09:00"
  }
  ```
  - Semua field wajib; `startTime`/`endTime` format `HH:mm` dan `endTime > startTime`.
  - Mengembalikan `409 SCHEDULE_CONFLICT` jika bentrok kelas atau guru pada `academicYearId`, `semester`, dan `day` yang sama.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bce507a1a9b1bfe4fda",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "senin",
      "startTime": "07:30",
      "endTime": "09:00",
      "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
      "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
      "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
      "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
      "createdAt": "2026-12-25T12:04:30.186Z",
      "updatedAt": "2026-12-25T12:04:30.186Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND` / `SUBJECT_NOT_FOUND` / `TEACHER_NOT_FOUND`, `409 SCHEDULE_CONFLICT`

#### `PATCH /schedules/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "day": "selasa",
    "startTime": "08:00",
    "endTime": "09:30"
  }
  ```
  - Field opsional: `academicYearId`, `semester`, `classId`, `subjectId`, `teacherId`, `day`, `startTime`, `endTime`.
- **Response `200`:** objek jadwal terbaru (sama seperti `POST /schedules`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `INVALID_TIME_RANGE`, `404 SCHEDULE_NOT_FOUND` / `*_NOT_FOUND`, `409 SCHEDULE_CONFLICT`

#### `DELETE /schedules/:id` — Role: `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 SCHEDULE_NOT_FOUND`

---

### 6.10 Attendances (`/attendances`)

#### `GET /attendances` — Role: `admin`, `principal`, `teacher`, `student`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `classId`, `studentId` (ObjectId, opsional)
  - `date`, `startDate`, `endDate` (`YYYY-MM-DD`, opsional)
  - `status` (`"hadir" | "izin" | "sakit" | "alpa"`, opsional)
  - `search` (string, opsional, max 100 — mencari nama/NISN siswa serta nama/tingkat/jurusan kelas)
- **Aturan Role:**
  - `teacher`: hanya melihat absensi kelas yang ia walikan (`homeroomTeacherId`).
  - `student`: hanya melihat absensi miliknya sendiri.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bcff50e4545b932a3ad",
        "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
        "classId": "6b2e5bc9507a1a9b1bfe4fc5",
        "date": "2026-12-25",
        "status": "hadir",
        "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
        "student": { "id": "...", "nisn": "9900112201", "name": "Siswa Testing" },
        "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
        "recordedByUser": { "id": "...", "name": null, "identifier": "19900101TESTING01", "role": "teacher" },
        "createdAt": "2026-12-25T12:04:31.594Z",
        "updatedAt": "2026-12-25T12:04:32.337Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `STUDENT_NOT_FOUND`

#### `POST /attendances` — Role: `teacher` (wali kelas), `admin`
- Bersifat **bulk upsert** (unik per `studentId + date`).
- **Request Body** (`.strict()`):
  ```json
  {
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "date": "2026-12-25",
    "records": [
      { "studentId": "6b2e5bc9507a1a9b1bfe4fbe", "status": "hadir" }
    ]
  }
  ```
  - `records`: min 1, max 200 item; `status`: `"hadir" | "izin" | "sakit" | "alpa"`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "date": "2026-12-25",
      "totalProcessed": 1,
      "insertedCount": 1,
      "updatedCount": 0
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_STUDENT_IDS`, `403 FORBIDDEN`, `404 CLASS_NOT_FOUND` / `TEACHER_NOT_FOUND`

#### `PATCH /attendances/:id` — Role: `teacher` (wali kelas), `admin`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`):
  ```json
  {
    "status": "izin"
  }
  ```
- **Response `200`:** objek attendance yang diperbarui lengkap dengan relasi (`student`, `class`, `recordedByUser`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 ATTENDANCE_NOT_FOUND` / `TEACHER_NOT_FOUND`

---

### 6.11 Grades (`/grades`)

#### `GET /grades` — Role: `admin`, `principal`, `teacher`, `student`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `studentId`, `subjectId`, `academicYearId` (ObjectId, opsional)
  - `semester` (`"ganjil" | "genap"`, opsional)
  - `type` (`"tugas" | "uts" | "uas"`, opsional)
  - `search` (string, opsional, max 100 — mencari nama/NISN siswa, nama/kode mapel, serta nama/tingkat/jurusan kelas via `enrollments`)
- **Aturan Role:**
  - `teacher`: hanya nilai mapel & kelas yang ia ajar di jadwal.
  - `student`: hanya nilainya sendiri.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bcf507a1a9b1bfe4fe1",
        "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
        "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "semester": "ganjil",
        "type": "tugas",
        "score": 92,
        "student": { "id": "...", "nisn": "9900112201", "name": "Siswa Testing" },
        "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
        "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
        "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
        "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
        "createdAt": "2026-12-25T12:04:32.785Z",
        "updatedAt": "2026-12-25T12:04:33.307Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `STUDENT_NOT_FOUND`

#### `POST /grades` — Role: `teacher`
- **Request Body** (`.strict()`):
  ```json
  {
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "type": "tugas",
    "score": 88
  }
  ```
  - `score`: angka `0` – `100`.
  - Guru hanya boleh menginput nilai untuk mapel & kelas yang sesuai jadwal mengajarnya (`403 FORBIDDEN` jika tidak).
- **Response `201`:** objek nilai lengkap dengan relasi (`student`, `subject`, `academicYear`, `class`, `teacher`).
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `STUDENT_NOT_ENROLLED`

#### `PATCH /grades/:id` — Role: `teacher`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "type": "uts",
    "score": 90
  }
  ```
- **Response `200`:** objek nilai lengkap dengan relasi (`student`, `subject`, `academicYear`, `class`, `teacher`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 GRADE_NOT_FOUND` / `TEACHER_NOT_FOUND` / `STUDENT_NOT_ENROLLED`

#### `DELETE /grades/:id` — Role: `teacher`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 GRADE_NOT_FOUND` / `TEACHER_NOT_FOUND` / `STUDENT_NOT_ENROLLED`

---

### 6.11b E-Rapor (`/report-cards`)

Flow E-Rapor: **Guru Mapel** (`submit-subject`) → **Wali Kelas** (`homeroom/validate` termasuk catatan & `promotionDecision` → langsung cetak `print` untuk mengubah status ke `published`, atau arsip `homeroom/forward-to-tu`) → **TU** (monitoring kelengkapan & status, pengaturan `raporMode` + pengesahan di `/report-cards/settings`, serta cetak leger *read-only*) → **Siswa** (`GET /report-cards/my` setelah `published`).

> **Catatan Integrasi Dasbor TU (`SekolahRaporLeger.vue`):**
> - **Sinkronisasi Mode Rapor (`raporMode`)**: Saat `onMounted`, panggil `GET /report-cards/settings` untuk membaca `raporMode` (`"semester"` atau `"promotion"`, default `"semester"`) sebagai sumber utama global per sekolah. Saat TU mengganti tombol mode, simpan via `PUT /report-cards/settings` dengan `{ "raporMode": "semester" | "promotion" }`.
> - **Modal & Leger Read-Only**: Endpoint `GET /report-cards` dan `GET /report-cards/:id` mengembalikan field `promotionDecision` dan `promotedToGrade` secara *read-only*. TU (`admin`) tidak memiliki akses mengubah nilai maupun keputusan kenaikan kelas; input dilakukan oleh Guru Mapel & Wali Kelas.
> - **Aturan `promotedToGrade` (Naik ke Kelas Berapa)**:
>   - Field `promotedToGrade` tersedia di seluruh response E-Rapor (`GET /report-cards`, `GET /report-cards/:id`, `GET /report-cards/my`, `POST /report-cards/:id/print`, `POST /report-cards/class/:classId/print`).
>   - Jika `promotionDecision === "naik_kelas"`: menggunakan override `promotedToGrade` dari input wali kelas saat `homeroom/validate`, atau dihitung otomatis +1 dari `class.grade` (mendukung angka `"1"`–`"11"` → `"2"`–`"12"` maupun Romawi `"I"`–`"XI"` → `"II"`–`"XII"`, serta `null` jika `class.grade` sudah `"12"`/`"XII"` atau tidak dikenali tanpa override).
>   - Jika `promotionDecision` selain `"naik_kelas"` (`"tinggal_kelas"`, `"lulus"`, `"tidak_lulus"`, atau `null`): `promotedToGrade` selalu bernilai `null`.
> - **Status Publish**: Hanya Wali Kelas (`teacher`) yang mengubah status rapor menjadi `published` melalui `POST /report-cards/:id/print` atau `POST /report-cards/class/:classId/print`. TU hanya mencetak leger secara *read-only* dan mengelola pengesahan sekolah.

> **Biodata Siswa Lengkap:** Endpoint `POST/PATCH /students` mendukung field opsional biodata lengkap rapor (`birthPlace`, `religion`, `childOrder`, `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`) yang otomatis ikut disertakan pada payload E-Rapor.

#### `POST /report-cards/submit-subject` — Role: `teacher`
Mengirim nilai mapel untuk satu kelas & semester ke wali kelas. Nilai `tugas`, `uts`, `uas` diambil otomatis dari `grades`, dihitung rata-rata berbobot (default `tugas: 0.3, uts: 0.35, uas: 0.35`) beserta predikat (`A`/`B`/`C`/`D`).
- **Request Body** (`.strict()`):
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "weights": { "tugas": 0.3, "uts": 0.35, "uas": 0.35 },
    "descriptions": [
      { "studentId": "6b2e5bc9507a1a9b1bfe4fbe", "description": "Sangat baik dalam pemecahan masalah." }
    ]
  }
  ```
  - `classId`, `subjectId`: ObjectId wajib.
  - `academicYearId`, `semester` (`"ganjil" | "genap"`): opsional (default ke tahun ajaran & semester aktif).
  - `weights`: opsional (`tugas`, `uts`, `uas` masing-masing `0..1` dengan total `> 0`; default `{ tugas: 0.3, uts: 0.35, uas: 0.35 }`).
  - `descriptions`: opsional (`studentId`, `description` max 500 karakter).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bd1507a1a9b1bfe4ff1",
      "status": "submitted",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "ganjil",
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "subject": { "id": "6b2e5bc7507a1a9b1bfe4faf", "code": "MTK01", "name": "Matematika" },
      "teacher": { "id": "6b2e5bc7507a1a9b1bfe4fb6", "name": "Budi Santoso" },
      "weights": { "tugas": 0.3, "uts": 0.35, "uas": 0.35 },
      "submittedAt": "2026-12-26T10:00:00.000Z",
      "totalStudents": 1,
      "items": [
        {
          "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
          "studentName": "Andi Pratama",
          "nisn": "9900112201",
          "tugasScore": 88,
          "utsScore": 85,
          "uasScore": 90,
          "finalScore": 87.65,
          "predicate": "B",
          "description": "Sangat baik dalam pemecahan masalah."
        }
      ]
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND` / `EMPTY_CLASS` / `MISSING_GRADES`, `403 FORBIDDEN` / `NOT_TEACHING_SUBJECT`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND` / `SUBJECT_NOT_FOUND`, `409 REPORT_CARD_LOCKED`

#### `GET /report-cards/homeroom/submissions` — Role: `teacher` (Wali Kelas)
- **Query Params** (`.strict()`): `classId` (ObjectId, opsional), `academicYearId` (ObjectId, opsional), `semester` (`"ganjil" | "genap"`, opsional)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "ganjil",
      "totalStudents": 30,
      "totalScheduledSubjects": 10,
      "totalSubmittedSubjects": 8,
      "subjects": [
        {
          "subject": { "id": "...", "code": "MTK01", "name": "Matematika" },
          "teacher": { "id": "...", "nip": "199001012020011001", "name": "Budi Santoso" },
          "submissionStatus": "submitted",
          "submissionId": "6b2e5bd1507a1a9b1bfe4ff1",
          "submittedAt": "2026-12-26T10:00:00.000Z",
          "validatedAt": null,
          "items": [
            {
              "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
              "studentName": "Andi Pratama",
              "nisn": "9900112201",
              "tugasScore": 88,
              "utsScore": 85,
              "uasScore": 90,
              "finalScore": 87.65,
              "predicate": "B",
              "description": "Sangat baik dalam pemecahan masalah."
            }
          ]
        }
      ]
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND`, `403 FORBIDDEN` / `NOT_HOMEROOM_TEACHER`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND`

#### `POST /report-cards/homeroom/validate` — Role: `teacher` (Wali Kelas)
- **Aturan Lock Per Siswa:** Jika sebagian siswa di kelas sudah berstatus `forwarded_to_tu` atau `published`, endpoint tetap dapat memvalidasi siswa lain yang belum terkunci. Error `409 REPORT_CARD_LOCKED` hanya dilempar jika ada `studentId` di dalam `studentNotes` yang sudah terkunci (atau jika seluruh siswa di kelas sudah terkunci). Siswa yang sudah `forwarded_to_tu`/`published` otomatis dilewati saat penyimpanan agar status & catatannya tidak tertimpa.
- **Request Body** (`.strict()`):
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "studentNotes": [
      {
        "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
        "homeroomNotes": "Pertahankan prestasi belajarmu.",
        "promotionDecision": "naik_kelas",
        "promotedToGrade": "11"
      }
    ]
  }
  ```
  - `classId` wajib; `academicYearId`, `semester`, `studentNotes` (`homeroomNotes` max 1000 karakter, `promotionDecision`: `"naik_kelas" | "tinggal_kelas" | "lulus" | "tidak_lulus"`, `promotedToGrade`: opsional string 1–20 karakter untuk override tingkat kelas tujuan saat `naik_kelas`; jika tidak diisi maka dihitung otomatis +1 dari `class.grade`, dan jika `promotionDecision` bukan `naik_kelas` maka nilai `promotedToGrade` diabaikan/dihapus) opsional.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "ganjil",
      "validatedSubjectsCount": 8,
      "validatedStudentsCount": 30,
      "validatedAt": "2026-12-26T11:00:00.000Z",
      "status": "validated"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND` / `NO_SUBJECT_SUBMISSIONS` / `EMPTY_CLASS`, `403 FORBIDDEN` / `NOT_HOMEROOM_TEACHER`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND`, `409 REPORT_CARD_LOCKED`

#### `POST /report-cards/homeroom/forward-to-tu` — Role: `teacher` (Wali Kelas)
- **Request Body** (`.strict()`):
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil"
  }
  ```
  - `classId` wajib; `academicYearId` & `semester` opsional.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "ganjil",
      "forwardedCount": 30,
      "forwardedAt": "2026-12-26T12:00:00.000Z",
      "status": "forwarded_to_tu"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND` / `REPORT_CARDS_NOT_VALIDATED`, `403 FORBIDDEN` / `NOT_HOMEROOM_TEACHER`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND`, `409 ALREADY_FORWARDED`

#### `POST /report-cards/notify-homeroom` (Alias: `POST /report-card/notify-homeroom`) — Role: `admin`, `principal`, `teacher`
- **Deskripsi:** Mengirim notifikasi pengingat/pengajuan validasi E-Rapor ke wali kelas (`recipientUserId` dari `classes.homeroomTeacherId`). Notifikasi disimpan di koleksi `notifications` (in-app) dan juga dikirim via email (Resend) jika `RESEND_API_KEY` dikonfigurasi dan wali kelas memiliki `email`.
- **Aturan Role `teacher`:** Guru hanya dapat mengirim notifikasi untuk kelas yang diwalikan atau kelas/mapel yang diajar pada tahun ajaran & semester terkait.
- **Request Body** (`.strict()`):
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "genap",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "message": "Nilai Matematika sudah dikirim, mohon divalidasi."
  }
  ```
  - `classId` wajib; `academicYearId`, `semester`, `subjectId`, dan `message` (1–1000 karakter) opsional.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "notificationId": "6b3400112233445566778899",
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "homeroomTeacher": { "id": "6b2e5bc7507a1a9b1bfe4fb6", "userId": "6b2e5bc7507a1a9b1bfe4fb5", "name": "Budi Santoso" },
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "genap",
      "subject": { "id": "6b2e5bc7507a1a9b1bfe4faf", "code": "MTK", "name": "Matematika" },
      "title": "Pengajuan Nilai E-Rapor: Matematika (X IPA 1)",
      "message": "Nilai Matematika sudah dikirim, mohon divalidasi.",
      "emailSent": false,
      "createdAt": "2026-12-31T03:20:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `HOMEROOM_NOT_ASSIGNED` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND`, `403 FORBIDDEN`, `404 CLASS_NOT_FOUND` / `TEACHER_NOT_FOUND` / `SUBJECT_NOT_FOUND` / `ACADEMIC_YEAR_NOT_FOUND`

#### `GET /report-cards` — Role: `admin` (TU), `principal`, `teacher`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `classId`, `academicYearId`, `studentId` (ObjectId, opsional)
  - `semester` (`"ganjil" | "genap"`, opsional)
  - `status` (`"validated" | "forwarded_to_tu" | "published"`, opsional)
  - `search` (string, opsional, max 100)
- `teacher` hanya melihat E-Rapor kelas yang diampunya sebagai wali kelas.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bd2507a1a9b1bfe4ff2",
        "status": "validated",
        "semester": "ganjil",
        "averageScore": 87.65,
        "totalSubjects": 1,
        "homeroomNotes": "Pertahankan prestasi belajarmu.",
        "promotionDecision": "naik_kelas",
        "promotedToGrade": "11",
        "printCount": 0,
        "administration": {
          "endorsementPlace": "Jakarta",
          "endorsementDate": "20 Desember 2026",
          "principalTitle": "Kepala Sekolah",
          "principalName": "Drs. H. Ahmad",
          "principalNip": "196801011995011001",
          "principalSignature": null
        },
        "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
        "class": { "id": "...", "name": "X IPA 1", "grade": "10", "major": "IPA" },
        "homeroomTeacher": { "id": "...", "nip": "199001012020011001", "name": "Budi Santoso" },
        "student": { "id": "...", "nisn": "9900112201", "name": "Andi Pratama", "gender": "L", "tanggal_lahir": "101008", "birthPlace": "Jakarta", "religion": "Islam", "childOrder": 1, "familyStatus": "Anak Kandung", "address": "Jl. Merdeka No. 10", "phone": "081234567890", "admission": {}, "previousEducation": {}, "parents": {}, "guardian": null },
        "subjects": [
          {
            "subjectId": "...",
            "subjectCode": "MTK01",
            "subjectName": "Matematika",
            "teacherId": "...",
            "teacherName": "Budi Santoso",
            "tugasScore": 88,
            "utsScore": 85,
            "uasScore": 90,
            "finalScore": 87.65,
            "predicate": "B",
            "description": "Sangat baik dalam pemecahan masalah."
          }
        ],
        "attendanceSummary": { "hadir": 20, "izin": 1, "sakit": 0, "alpa": 0, "total": 21 },
        "workflow": { "validatedAt": "2026-12-26T11:00:00.000Z", "forwardedAt": null, "printedAt": null, "publishedAt": null },
        "createdAt": "2026-12-26T11:00:00.000Z",
        "updatedAt": "2026-12-26T11:00:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN`

#### `GET /report-cards/my` — Role: `student`
- **Query Params** (`.strict()`): `academicYearId` (ObjectId, opsional), `semester` (`"ganjil" | "genap"`, opsional)
- **Response `200`:** `{ "success": true, "data": [ /* array EnrichedReportCard berstatus "published", disertai field "school": { "id", "name", "schoolName", "npsn", "logoGaruda", "logoTutWuriHandayani", "nomenklaturKementerian" } */ ] }`
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 STUDENT_NOT_FOUND`

#### `GET /report-cards/:id` — Role: `admin`, `principal`, `teacher`, `student`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:** `{ "success": true, "data": { /* EnrichedReportCard lengkap dengan "school": { "id", "name", "schoolName", "npsn", "logoGaruda", "logoTutWuriHandayani", "nomenklaturKementerian" } */ } }`
- **Error:** `400 INVALID_OBJECT_ID`, `403 FORBIDDEN` / `REPORT_CARD_NOT_PUBLISHED`, `404 REPORT_CARD_NOT_FOUND`

#### `GET /report-cards/settings` — Role: `admin`, `principal`, `teacher`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "raporMode": "semester",
      "endorsementPlace": "Jakarta",
      "endorsementDate": "20 Desember 2026",
      "principalTitle": "Kepala Sekolah",
      "principalName": "Drs. H. Ahmad",
      "principalNip": "196801011995011001",
      "principalSignature": null,
      "updatedAt": "2026-12-26T09:00:00.000Z"
    }
  }
  ```

#### `PUT /report-cards/settings` — Role: `admin`, `principal`
- **Request Body** (`.strict()`, minimal 1 field pengaturan):
  ```json
  {
    "academicYearId": "6b30ce95051be6c26a61910f",
    "semester": "genap",
    "raporMode": "promotion",
    "assessmentDeadline": "2026-12-30",
    "endorsementPlace": "Jakarta",
    "endorsementDate": "20 Desember 2026",
    "principalTitle": "Kepala Sekolah",
    "principalName": "Drs. H. Ahmad",
    "principalNip": "196801011995011001",
    "principalSignature": "data:image/png;base64,..."
  }
  ```
  - `assessmentDeadline`: string `YYYY-MM-DD` atau `null` (batas tanggal input nilai guru).
  - `academicYearId` & `semester`: opsional (diterima agar kompatibel dengan payload FE).
- **Response `200`:** objek settings terbaru (termasuk `assessmentDeadline`).
- **Error:** `400 VALIDATION_ERROR`

#### `POST /report-cards/:id/print` — Role: `teacher` (Wali Kelas)
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (opsional, `.strict()`): `{ endorsementPlace?, endorsementDate?, principalTitle?, principalName?, principalNip?, principalSignature? }` untuk override data pengesahan.
- Menambah `printCount`, mencatat `printedAt`, mengubah status menjadi `published` (otomatis bisa diakses siswa).
- **Response `200`:** `{ "success": true, "data": { /* EnrichedReportCard siap cetak lengkap dengan "school" & "administration" */ } }`
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN` / `NOT_HOMEROOM_TEACHER`, `404 REPORT_CARD_NOT_FOUND`

#### `POST /report-cards/class/:classId/print` — Role: `teacher` (Wali Kelas)
- **Path Params:** `classId` (ObjectId 24 hex)
- **Request Body** (opsional, `.strict()`): `{ academicYearId?, semester?, endorsementPlace?, endorsementDate?, principalTitle?, principalName?, principalNip?, principalSignature? }`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "class": { "id": "6b2e5bc8507a1a9b1bfe4fb9", "name": "X IPA 1", "grade": "10", "major": "IPA" },
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "academicYear": "2026/2027",
      "semester": "ganjil",
      "totalPrinted": 30,
      "printedAt": "2026-12-26T13:00:00.000Z",
      "items": [ /* array EnrichedReportCard */ ]
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND`, `403 FORBIDDEN` / `NOT_HOMEROOM_TEACHER`, `404 ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND`, `409 NO_PRINTABLE_REPORT_CARDS`

---

### 6.12 Journals (`/journals`)

#### `GET /journals` — Role: `admin`, `principal`, `teacher`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `teacherId`, `scheduleId` (ObjectId, opsional)
  - `date`, `startDate`, `endDate` (`YYYY-MM-DD`, opsional)
  - `search` (string, opsional, max 100 — mencari `topic`, `notes`, nama/NIP guru, nama kelas, serta nama/kode mapel)
- **Aturan Role:** `teacher` hanya melihat jurnal miliknya sendiri.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bd0507a1a9b1bfe4fe7",
        "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
        "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
        "date": "2026-12-25",
        "topic": "Aljabar Linear",
        "notes": "Latihan soal halaman 10-12.",
        "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
        "schedule": { "id": "...", "day": "senin", "startTime": "07:30", "endTime": "09:30", "semester": "ganjil" },
        "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
        "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
        "createdAt": "2026-12-25T12:04:33.760Z",
        "updatedAt": "2026-12-25T12:04:34.236Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND`

#### `POST /journals` — Role: `teacher`
- **Request Body** (`.strict()`):
  ```json
  {
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-25",
    "topic": "Aljabar Linear",
    "notes": "Latihan soal halaman 10-12."
  }
  ```
  - `scheduleId` wajib milik guru yang login (`403 FORBIDDEN` jika bukan); `topic` (1–200), `notes` (opsional, max 2000).
  - Unik per `scheduleId + date` (`409 DUPLICATE_JOURNAL` jika sudah ada).
- **Response `201`:** objek jurnal lengkap dengan relasi (`teacher`, `schedule`, `class`, `subject`).
- **Error:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `SCHEDULE_NOT_FOUND`, `409 DUPLICATE_JOURNAL`

#### `PATCH /journals/:id` — Role: `teacher`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "topic": "Aljabar Linear Lanjutan",
    "notes": null
  }
  ```
- **Response `200`:** objek jurnal lengkap dengan relasi (`teacher`, `schedule`, `class`, `subject`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `JOURNAL_NOT_FOUND`

#### `DELETE /journals/:id` — Role: `teacher`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `403 FORBIDDEN`, `404 TEACHER_NOT_FOUND` / `JOURNAL_NOT_FOUND`

---

### 6.13 Announcements (`/announcements`)

#### `GET /announcements` — Role: `admin`, `principal`, `teacher`, `student`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `targetRole` (`"admin" | "principal" | "teacher" | "student"`, hanya efektif untuk `admin`/`principal`)
  - `classId` (ObjectId 24 hex, opsional — filter pengumuman yang menargetkan kelas tertentu)
  - `search` (string, opsional, max 100 — mencari `title` atau `content`)
- **Aturan Role:**
  - `admin` / `principal`: melihat seluruh pengumuman.
  - `teacher`: melihat pengumuman yang menargetkan `"teacher"` **atau** pengumuman yang dibuat oleh akun guru tersebut sendiri (`createdBy`).
  - `student`: melihat pengumuman yang menargetkan `"student"` yang bersifat global (tanpa `targetClassIds`) **atau** yang `targetClassIds`-nya mencakup kelas aktif siswa pada tahun ajaran aktif.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bd3507a1a9b1bfe4ff5",
        "title": "Info Praktikum Kimia",
        "content": "Besok wajib membawa jas lab dan modul praktikum.",
        "targetRoles": ["student"],
        "targetClassIds": ["6b2e5bc6507a1a9b1bfe4faa"],
        "targetClasses": [
          {
            "id": "6b2e5bc6507a1a9b1bfe4faa",
            "name": "X IPA 1",
            "grade": "10",
            "major": "IPA"
          }
        ],
        "createdBy": "6b2e5bc5507a1a9b1bfe4fa5",
        "publishedAt": "2026-12-25T01:00:00.000Z",
        "createdAt": "2026-12-25T01:00:00.000Z",
        "updatedAt": "2026-12-25T01:00:00.000Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

#### `GET /announcements/targets` — Role: `admin`, `principal`, `teacher`
Mengambil daftar kelas yang diizinkan sebagai penerima pengumuman pada tahun ajaran aktif (untuk dropdown / multi-select di FE).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "academicYear": {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil"
      },
      "homeroomClass": {
        "id": "6b2e5bc6507a1a9b1bfe4faa",
        "name": "X IPA 1",
        "grade": "10",
        "major": "IPA"
      },
      "taughtClasses": [
        {
          "id": "6b2e5bc6507a1a9b1bfe4faa",
          "name": "X IPA 1",
          "grade": "10",
          "major": "IPA"
        },
        {
          "id": "6b2e5bc6507a1a9b1bfe4fab",
          "name": "X IPA 2",
          "grade": "10",
          "major": "IPA"
        }
      ],
      "allowedClasses": [
        {
          "id": "6b2e5bc6507a1a9b1bfe4faa",
          "name": "X IPA 1",
          "grade": "10",
          "major": "IPA",
          "isHomeroom": true,
          "isTaught": true
        },
        {
          "id": "6b2e5bc6507a1a9b1bfe4fab",
          "name": "X IPA 2",
          "grade": "10",
          "major": "IPA",
          "isHomeroom": false,
          "isTaught": true
        }
      ]
    }
  }
  ```
- **Error:** `404 TEACHER_NOT_FOUND` (jika profil guru belum terdaftar)

#### `POST /announcements` — Role: `admin`, `principal`, `teacher`
- **Request Body** (`.strict()`):
  ```json
  {
    "title": "Info Praktikum Kimia",
    "content": "Besok wajib membawa jas lab dan modul praktikum.",
    "targetClassIds": ["6b2e5bc6507a1a9b1bfe4faa", "6b2e5bc6507a1a9b1bfe4fab"],
    "publishedAt": "2026-12-25T08:00:00+07:00"
  }
  ```
  - `title` (1–200), `content` (1–5000).
  - `targetClassIds` (array ObjectId 24 hex, max 100):
    - **Wajib untuk `teacher`** (minimal 1 kelas). Hanya boleh berisi kelas yang diwalikan (`homeroomTeacherId`) atau diampu (`schedules`) pada tahun ajaran aktif.
    - **Opsional untuk `admin`/`principal`**.
  - `targetRoles` (array 1–4 role: `admin | principal | teacher | student`):
    - **Untuk `teacher`**: opsional (otomatis di-set ke `["student"]`). Jika dikirim selain `"student"`, ditolak dengan `403 FORBIDDEN_TARGET_ROLE`.
    - **Untuk `admin`/`principal`**: opsional jika `targetClassIds` diisi (default `["student"]`), wajib jika `targetClassIds` tidak diisi.
  - `publishedAt`: opsional ISO 8601 datetime dengan offset (default waktu saat dibuat).
- **Response `201`:** objek pengumuman terbaru (sama seperti item `GET /announcements`).
- **Contoh Error `403 CLASS_ACCESS_DENIED` (guru memilih kelas yang tidak diwalikan/diampu):**
  ```json
  {
    "success": false,
    "error": {
      "code": "CLASS_ACCESS_DENIED",
      "message": "Anda tidak memiliki akses untuk mengirim pengumuman ke salah satu kelas yang dipilih."
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `TARGET_CLASSES_REQUIRED` / `TARGET_ROLES_REQUIRED` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND`, `403 CLASS_ACCESS_DENIED` / `FORBIDDEN_TARGET_ROLE`, `404 TEACHER_NOT_FOUND` / `CLASS_NOT_FOUND`

#### `PATCH /announcements/:id` — Role: `admin`, `principal`
- **Path Params:** `id` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "title": "Revisi Info Libur Semester",
    "targetRoles": ["teacher", "student"],
    "targetClassIds": ["6b2e5bc6507a1a9b1bfe4faa"]
  }
  ```
  - `targetClassIds` bisa diisi array ObjectId kelas, `[]`, atau `null` untuk menghapus target kelas.
- **Response `200`:** objek pengumuman terbaru.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 ANNOUNCEMENT_NOT_FOUND` / `CLASS_NOT_FOUND`

#### `DELETE /announcements/:id` — Role: `admin`, `principal`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 ANNOUNCEMENT_NOT_FOUND`

---

### 6.14 Principal Dashboard (`/principal`) — Role: `principal`

#### `GET /principal/dashboard-summary`
- **Query Params** (`.strict()`): `date` (opsional `YYYY-MM-DD`, default hari ini zona `Asia/Jakarta`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "timezone": "Asia/Jakarta",
      "date": "2026-12-25",
      "activeAcademicYear": {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil"
      },
      "counts": {
        "totalStudents": 120,
        "activeStudents": 118,
        "totalTeachers": 15,
        "totalClasses": 6,
        "totalSubjects": 12,
        "totalSchedules": 48,
        "totalAnnouncements": 5
      },
      "attendanceToday": {
        "date": "2026-12-25",
        "hadir": 110,
        "izin": 5,
        "sakit": 2,
        "alpa": 1,
        "total": 118
      },
      "journalsToday": 12,
      "averageGrade": 85.4,
      "recentAnnouncements": [
        {
          "id": "6b2e5bd3507a1a9b1bfe4ff5",
          "title": "Info Libur Semester",
          "targetRoles": ["admin", "principal", "teacher", "student"],
          "publishedAt": "2026-12-25T01:00:00.000Z"
        }
      ]
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

---

### 6.15 Student Portal (`/student`) — Role: `student`

#### `GET /student/portal`
- Endpoint agregat satu panggilan untuk dashboard siswa (identitas diambil strict dari JWT tanpa param `studentId`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "profile": {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Siswa Testing",
        "gender": "L",
        "status": "active"
      },
      "academicYear": {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil"
      },
      "class": {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X IPA 1",
        "grade": "10",
        "major": "IPA"
      },
      "schedules": [
        {
          "id": "6b2e5bce507a1a9b1bfe4fda",
          "day": "senin",
          "startTime": "07:30",
          "endTime": "09:30",
          "subject": { "code": "MTK01", "name": "Matematika" },
          "teacher": { "name": "Budi Santoso" }
        }
      ],
      "attendanceSummary": {
        "hadir": 20,
        "izin": 1,
        "sakit": 0,
        "alpa": 0,
        "total": 21
      },
      "recentAttendances": [
        {
          "id": "6b2e5bcff50e4545b932a3ad",
          "date": "2026-12-25",
          "status": "hadir"
        }
      ],
      "grades": [
        {
          "id": "6b2e5bcf507a1a9b1bfe4fe1",
          "semester": "ganjil",
          "type": "tugas",
          "score": 92,
          "subject": { "code": "MTK01", "name": "Matematika" }
        }
      ],
      "announcements": [
        {
          "id": "6b2e5bd3507a1a9b1bfe4ff5",
          "title": "Info Libur Semester",
          "content": "Kegiatan belajar mengajar libur mulai tanggal...",
          "publishedAt": "2026-12-25T01:00:00.000Z"
        }
      ]
    }
  }
  ```
- **Error:** `401 UNAUTHORIZED`, `404 STUDENT_NOT_FOUND`

---

### 6.16 Public Schedule (`/public`) — Publik (Tanpa Login)

#### `GET /public/schedule`
- **Query Params** (`.strict()`): `page` (default `1`), `limit` (1–100, default `20`), `academicYearId` (ObjectId, opsional), `semester` (`"ganjil" | "genap"`, opsional), `classId` (ObjectId, opsional), `day` (`"senin" | "selasa" | "rabu" | "kamis" | "jumat" | "sabtu"`, opsional)
- Default menggunakan tahun ajaran & semester aktif.
- Tidak memuat data sensitif (siswa, NIP, email, tanggal lahir, atau ID akun).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "semester": "ganjil",
        "day": "senin",
        "startTime": "07:30",
        "endTime": "09:30",
        "class": { "name": "X IPA 1", "grade": "10", "major": "IPA" },
        "subject": { "code": "MTK01", "name": "Matematika" },
        "teacher": { "name": "Guru Testing" }
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`

---

### 6.17 Alumni (`/alumni`) — Role: `admin`, `principal` (read-only)

#### `GET /alumni` — Role: `admin`, `principal`
- **Query Params** (`.strict()`):
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `academicYearId` (ObjectId, opsional)
  - `graduationYear` (string, opsional, contoh `"2027"`)
  - `classId` (ObjectId, opsional — kelas asal)
  - `search` (string, opsional, max 100 — mencari `name`, `nisn`, `certificateNumber`, atau `sklNumber`)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Andi Pratama",
        "gender": "L",
        "birthPlace": "Jakarta",
        "tanggal_lahir": "101008",
        "graduation": {
          "status": "graduated",
          "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
          "academicYear": "2026/2027",
          "graduationYear": "2027",
          "graduationDate": "2027-05-05",
          "classId": "6b2e5bc6507a1a9b1bfe4fc9",
          "className": "XII IPA 1",
          "major": "IPA",
          "certificateNumber": "DN-01/D-SMA/2027/00123",
          "sklNumber": "421.3/045/SKL/2027",
          "notes": null,
          "graduatedAt": "2027-05-05T03:00:00.000Z"
        }
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```

#### `POST /alumni` — Role: `admin`
Meluluskan siswa secara manual (otomatis mengubah `students.status` dan `users.status` menjadi `"inactive"`).
- **Request Body** (`.strict()`):
  ```json
  {
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "classId": "6b2e5bc6507a1a9b1bfe4fc9",
    "graduationDate": "2027-05-05",
    "certificateNumber": "DN-01/D-SMA/2027/00123",
    "sklNumber": "421.3/045/SKL/2027",
    "notes": "Lulus tahun ajaran 2026/2027"
  }
  ```
  - Wajib: `studentId`. Opsional: `academicYearId` (default tahun ajaran aktif), `classId` (default kelas enrollment siswa pada tahun ajaran tersebut), `graduationDate` (`YYYY-MM-DD`, default hari ini Asia/Jakarta), `graduationYear` (default 4 digit awal `graduationDate`), `certificateNumber`, `sklNumber`, `notes`.
- **Response `201`:** objek alumni (format item `GET /alumni`).
- **Contoh Error `409 DUPLICATE_CERTIFICATE_NUMBER`:**
  ```json
  {
    "success": false,
    "error": {
      "code": "DUPLICATE_CERTIFICATE_NUMBER",
      "message": "Nomor ijazah atau nomor SKL sudah dipakai oleh alumni lain."
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `ACTIVE_ACADEMIC_YEAR_NOT_FOUND`, `404 STUDENT_NOT_FOUND` / `ACADEMIC_YEAR_NOT_FOUND` / `CLASS_NOT_FOUND`, `409 ALREADY_GRADUATED` / `DUPLICATE_CERTIFICATE_NUMBER`

#### `GET /alumni/:studentId` — Role: `admin`, `principal`
- **Path Params:** `studentId` (ObjectId 24 hex)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "nisn": "9900112201",
      "name": "Andi Pratama",
      "gender": "L",
      "birthPlace": "Jakarta",
      "tanggal_lahir": "101008",
      "graduation": {
        "status": "graduated",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "academicYear": "2026/2027",
        "graduationYear": "2027",
        "graduationDate": "2027-05-05",
        "classId": "6b2e5bc6507a1a9b1bfe4fc9",
        "className": "XII IPA 1",
        "major": "IPA",
        "certificateNumber": "DN-01/D-SMA/2027/00123",
        "sklNumber": "421.3/045/SKL/2027",
        "notes": null,
        "graduatedAt": "2027-05-05T03:00:00.000Z"
      },
      "parents": {
        "fatherName": "Ahmad Santoso",
        "motherName": "Siti Aminah",
        "address": "Jl. Merdeka No. 10, Jakarta",
        "phone": "081234567890",
        "fatherOccupation": "Wiraswasta",
        "motherOccupation": "Ibu Rumah Tangga"
      },
      "guardian": null
    }
  }
  ```
- **Error:** `400 INVALID_OBJECT_ID`, `404 ALUMNI_NOT_FOUND`

#### `PATCH /alumni/:studentId` — Role: `admin`
- **Path Params:** `studentId` (ObjectId 24 hex)
- **Request Body** (`.strict()`, minimal 1 field):
  ```json
  {
    "graduationDate": "2027-05-05",
    "graduationYear": "2027",
    "certificateNumber": "DN-01/D-SMA/2027/00123",
    "sklNumber": "421.3/045/SKL/2027",
    "notes": "Ijazah asli sudah diambil."
  }
  ```
  - Jika `graduationDate` diubah tanpa mengirim `graduationYear`, maka `graduationYear` otomatis diperbarui mengikuti 4 digit tahun dari `graduationDate`.
- **Response `200`:** objek detail alumni terbaru (format sama seperti `GET /alumni/:studentId`).
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 ALUMNI_NOT_FOUND`, `409 DUPLICATE_CERTIFICATE_NUMBER`

#### `GET /alumni/:studentId/certificate` — Role: `admin`, `principal`
- **Path Params:** `studentId` (ObjectId 24 hex)
- **Query Params:** `type` (`"skl" | "ijazah"`, opsional, default `"skl"`)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "type": "skl",
      "school": {
        "id": "6b2d16687d43627f2158a4fe",
        "name": "SMA TESTING NEW",
        "schoolName": "SMA TESTING NEW",
        "npsn": "20101234",
        "logoGaruda": "data:image/svg+xml;base64,...",
        "logoTutWuriHandayani": "data:image/svg+xml;base64,...",
        "nomenklaturKementerian": "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA"
      },
      "student": {
        "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Andi Pratama",
        "gender": "L",
        "birthPlace": "Jakarta",
        "tanggal_lahir": "101008",
        "parents": {
          "fatherName": "Ahmad Santoso",
          "motherName": "Siti Aminah"
        }
      },
      "graduation": {
        "academicYear": "2026/2027",
        "graduationYear": "2027",
        "graduationDate": "2027-05-05",
        "className": "XII IPA 1",
        "major": "IPA",
        "certificateNumber": "DN-01/D-SMA/2027/00123",
        "sklNumber": "421.3/045/SKL/2027",
        "averageFinalScore": 87.65
      },
      "administration": {
        "endorsementPlace": "Jakarta",
        "endorsementDate": "05 Mei 2027",
        "principalTitle": "Kepala Sekolah",
        "principalName": "Drs. H. Ahmad",
        "principalNip": "196801011995011001",
        "principalSignature": null
      }
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `404 ALUMNI_NOT_FOUND`

#### `GET /alumni/:studentId/print` — Role: `admin`, `principal`
- **Deskripsi:** Mengambil payload JSON siap cetak SKL / Ijazah untuk pratinjau cetak di frontend (tanpa mencatat audit log).
- **Path Params:** `studentId` (ObjectId 24 hex)
- **Query Params:** `type` (`"skl" | "ijazah"`, opsional, default `"skl"`)
- **Response `200`:** sama dengan `GET /alumni/:studentId/certificate`.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 ALUMNI_NOT_FOUND`

#### `POST /alumni/:studentId/print` — Role: `admin`, `principal`
- **Deskripsi:** Mengembalikan payload JSON siap cetak SKL / Ijazah sekaligus mencatat aktivitas cetak (`alumni.print`) ke `audit_logs`.
- **Path Params:** `studentId` (ObjectId 24 hex)
- **Query Params:** `type` (`"skl" | "ijazah"`, opsional)
- **Request Body** (`.strict()`, opsional):
  ```json
  {
    "type": "ijazah"
  }
  ```
  - Prioritas penentuan `type`: `body.type` -> `query.type` -> `"skl"`.
- **Response `200`:** sama dengan `GET /alumni/:studentId/certificate` dengan `data.type` sesuai pilihan.
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 ALUMNI_NOT_FOUND`

---

### 6.18 School Profile (`/school-profile`)

> `GET /school-profile` dapat menggunakan token role `admin`, `principal`, `teacher`, atau `student` yang cocok dengan `:schoolSlug`, maupun token `super_service`. Endpoint pembaruan profil dan upload (`PUT`/`PATCH`/`POST`) dapat diakses oleh `super_service` (dari `POST /api/v1/super-service/auth/login`) maupun user tenant dengan role `admin` atau `principal`.

#### `GET /school-profile` — Role: seluruh role tenant & `super_service`
- **Deskripsi:** Mengambil profil, NPSN, bahan kop surat, dan aset cetak sekolah (`npsn`, `fotoProfile`, `logo_sekolah`, `logoPemda`, `logoGaruda`, `logoTutWuriHandayani`, `nomenklaturKementerian`, `visi`, `misi`, `kopBaris1`, `kopBaris2`, `alamatLengkap`, `teleponEmailKop`) dari koleksi `school_profile` tenant. Jika belum pernah diisi, `logoGaruda`, `logoTutWuriHandayani`, dan `nomenklaturKementerian` otomatis mengembalikan aset/nilai default dari backend, sedangkan field lain bernilai `null` beserta `schoolId` dan `schoolName`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc6507a1a9b1bfe4fb0",
      "schoolId": "6b2d16687d43627f2158a4fe",
      "schoolName": "SMA TESTING",
      "npsn": "20101234",
      "fotoProfile": "data:image/png;base64,...",
      "logo_sekolah": "data:image/png;base64,...",
      "logoPemda": "data:image/png;base64,...",
      "logoGaruda": "data:image/svg+xml;base64,...",
      "logoTutWuriHandayani": "data:image/svg+xml;base64,...",
      "nomenklaturKementerian": "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA",
      "visi": "Menjadi sekolah unggul berkarakter.",
      "misi": [
        "Meningkatkan mutu pembelajaran berbasis teknologi.",
        "Membentuk karakter siswa yang disiplin dan berakhlak."
      ],
      "kopBaris1": "PEMERINTAH PROVINSI DKI JAKARTA",
      "kopBaris2": "DINAS PENDIDIKAN",
      "alamatLengkap": "Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat 10310",
      "teleponEmailKop": "Telp. (021) 3145678 • Email: info@sekolah.sch.id",
      "updatedBy": "6b2e5bc6507a1a9b1bfe4fa0",
      "createdAt": "2026-12-31T02:00:00.000Z",
      "updatedAt": "2026-12-31T02:10:00.000Z"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `PUT /school-profile` & `PATCH /school-profile` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Menyimpan atau memperbarui profil, NPSN, kop surat, dan identitas cetak sekolah (upsert). Mengisi `null` atau `""` pada `logoGaruda`, `logoTutWuriHandayani`, atau `nomenklaturKementerian` akan mereset field tersebut ke nilai default backend.
- **Request Body** (`.strict()`, minimal satu field wajib diisi, limit payload JSON `5 MB`):
  ```json
  {
    "npsn": "20101234",
    "visi": "Menjadi sekolah unggul berkarakter.",
    "misi": [
      "Meningkatkan mutu pembelajaran.",
      "Membentuk karakter siswa yang disiplin."
    ],
    "kopBaris1": "PEMERINTAH PROVINSI DKI JAKARTA",
    "kopBaris2": "DINAS PENDIDIKAN",
    "alamatLengkap": "Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat 10310",
    "teleponEmailKop": "Telp. (021) 3145678 • Email: info@sekolah.sch.id",
    "logoGaruda": "https://cdn.example.com/assets/garuda-pancasila.png",
    "logoTutWuriHandayani": "https://cdn.example.com/assets/tut-wuri-handayani.png",
    "nomenklaturKementerian": "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA"
  }
  ```
  - `npsn`: string tepat 8 digit angka (`/^\d{8}$/`, opsional)
  - `visi`: string (opsional, maks 5000 karakter)
  - `misi`: string (maks 5000 karakter) **atau** array of string (maks 50 item, tiap item 1–1000 karakter)
  - `kopBaris1`: string (opsional, maks 200 karakter — Kop Baris 1 Pemda / Yayasan)
  - `kopBaris2`: string (opsional, maks 200 karakter — Kop Baris 2 Dinas / Bidang)
  - `alamatLengkap`: string (opsional, maks 500 karakter — Alamat Lengkap Sekolah)
  - `teleponEmailKop`: string (opsional, maks 200 karakter — Telepon & Email Kop)
  - `logoGaruda`: string URL/Base64 atau `null` (opsional, maks 5.000.000 karakter)
  - `logoTutWuriHandayani`: string URL/Base64 atau `null` (opsional, maks 5.000.000 karakter)
  - `nomenklaturKementerian`: string atau `null` (opsional, maks 300 karakter)
- **Response `200`:** sama dengan `GET /school-profile`.
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `POST /school-profile/foto`, `PUT /school-profile/foto`, & `PATCH /school-profile/foto` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Mengunggah foto profil sekolah (`multipart/form-data`). Gambar dikonversi menjadi Data URL base64 (`data:image/...;base64,...`) dan disimpan ke field `fotoProfile`.
- **Form Data:**
  - Field file: `fotoProfile` atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** sama dengan `GET /school-profile` dengan `fotoProfile` terbaru.
- **Error:** `400 FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `POST /school-profile/logo`, `PUT /school-profile/logo`, & `PATCH /school-profile/logo` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Mengunggah logo sekolah (`multipart/form-data`). Gambar dikonversi menjadi Data URL base64 (`data:image/...;base64,...`) dan disimpan ke field `logo_sekolah`.
- **Form Data:**
  - Field file: `logo_sekolah`, `logo`, atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** sama dengan `GET /school-profile` dengan `logo_sekolah` terbaru.
- **Error:** `400 FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `POST /school-profile/logo-pemda`, `PUT /school-profile/logo-pemda`, & `PATCH /school-profile/logo-pemda` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Mengunggah logo pemda untuk kop surat (`multipart/form-data`). Gambar dikonversi menjadi Data URL base64 (`data:image/...;base64,...`) dan disimpan ke field `logoPemda`.
- **Form Data:**
  - Field file: `logoPemda`, `logo_pemda`, atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** sama dengan `GET /school-profile` dengan `logoPemda` terbaru.
- **Error:** `400 FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `POST /school-profile/logo-garuda`, `PUT /school-profile/logo-garuda`, & `PATCH /school-profile/logo-garuda` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Mengunggah logo Garuda Pancasila untuk blangko Ijazah (`multipart/form-data`). Disarankan menggunakan PNG transparan min. 512x512 px. Gambar dikonversi menjadi Data URL base64 dan disimpan ke field `logoGaruda`.
- **Form Data:**
  - Field file: `logoGaruda`, `logo_garuda`, atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** sama dengan `GET /school-profile` dengan `logoGaruda` terbaru.
- **Error:** `400 FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

#### `POST /school-profile/logo-tut-wuri`, `PUT /school-profile/logo-tut-wuri`, & `PATCH /school-profile/logo-tut-wuri` — Role: `super_service`, `admin`, `principal`
- **Deskripsi:** Mengunggah logo Tut Wuri Handayani untuk watermark latar belakang Ijazah/SKL/Rapor dan logo kiri atas Ijazah (`multipart/form-data`). Disarankan menggunakan PNG transparan min. 512x512 px. Gambar dikonversi menjadi Data URL base64 dan disimpan ke field `logoTutWuriHandayani`.
- **Form Data:**
  - Field file: `logoTutWuriHandayani`, `logo_tut_wuri_handayani`, atau `file`
  - Format yang didukung: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Ukuran maksimal: `2 MB`
- **Response `200`:** sama dengan `GET /school-profile` dengan `logoTutWuriHandayani` terbaru.
- **Error:** `400 FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` / `UPLOAD_ERROR`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 TENANT_NOT_FOUND`

---

### 6.19 Notifications (`/notifications`) — Role: Semua Role Login (`admin`, `principal`, `teacher`, `student`)

> Endpoint notifikasi in-app untuk membaca notifikasi milik user yang sedang login (termasuk notifikasi wali kelas dari `POST /report-cards/notify-homeroom`).

#### `GET /notifications`
- **Query Params** (`.strict()`):
  - `page` (number, default `1`), `limit` (number, 1–100, default `20`)
  - `unreadOnly` (`"true" | "false"`, opsional — jika `"true"`, hanya mengembalikan notifikasi yang belum dibaca)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b3400112233445566778899",
        "recipientUserId": "6b2e5bc7507a1a9b1bfe4fb5",
        "senderUserId": "6b2e5bc7507a1a9b1bfe4fb1",
        "type": "report_card_notify",
        "title": "Pengajuan Nilai E-Rapor: Matematika (X IPA 1)",
        "message": "Nilai Matematika sudah dikirim, mohon divalidasi.",
        "data": {
          "classId": "6b2e5bc8507a1a9b1bfe4fb9",
          "className": "X IPA 1",
          "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
          "academicYear": "2026/2027",
          "semester": "genap",
          "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
          "subjectName": "Matematika"
        },
        "isRead": false,
        "readAt": null,
        "createdAt": "2026-12-31T03:20:00.000Z"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 1
    }
  }
  ```

#### `GET /notifications/unread-count`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "unreadCount": 1
    }
  }
  ```

#### `PATCH /notifications/read-all`
- **Deskripsi:** Menandai semua notifikasi milik user yang belum dibaca menjadi sudah dibaca.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "updatedCount": 1
    }
  }
  ```

#### `PATCH /notifications/:id/read`
- **Path Params:** `id` (ObjectId 24 hex)
- **Response `200`:** objek notifikasi terbaru dengan `isRead: true` dan `readAt` terisi.
- **Error:** `400 INVALID_OBJECT_ID`, `401 UNAUTHORIZED`, `404 NOTIFICATION_NOT_FOUND`

---

### 6.20 Monitoring Penilaian (`/monitoring`) — Role: `admin`, `principal`

> Endpoint untuk memantau progres input nilai guru (`tugas`, `uts`, `uas` & pengajuan E-Rapor) per kelas dan mata pelajaran, melihat rincian nilai siswa, serta mengirim pengingat in-app (`type: "report_card_notify"`) ke guru mapel dan wali kelas.

#### `GET /monitoring/penilaian`
- **Query Params** (`.strict()`, opsional):
  - `academicYearId` (ObjectId 24 hex, default tahun ajaran aktif)
  - `semester` (`"ganjil" | "genap"`, default semester aktif)
- **Aturan Perhitungan:**
  - `progress`: persentase `0–100` dari `(komponen tugas+uts+uas terisi / (totalSiswaEnrolled * 3)) * 100`.
  - `status`: `"Tervalidasi"` (`report_card_submissions.status === "validated"`), `"Terkirim"` (`"submitted"`), `"Draf"` (ada minimal 1 nilai di `grades`), atau `"Belum Mulai"`.
  - `finalizedCount`: jumlah paket mapel yang sudah berstatus `"Terkirim"` atau `"Tervalidasi"`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "deadline": "2026-12-30",
      "summary": {
        "totalPackages": 20,
        "finalizedCount": 4,
        "pendingCount": 16,
        "classCount": 12
      },
      "classes": [
        {
          "classId": "6b352b9124b0bb8eb993bae4",
          "className": "X-1",
          "grade": "X",
          "major": "",
          "homeroomTeacherName": "Drs. H. Miftahul Huda, M.Pd.I.",
          "subjects": [
            {
              "id": "6b352b9224b0bb8eb993bb99",
              "scheduleId": "6b352b9224b0bb8eb993bb99",
              "classId": "6b352b9124b0bb8eb993bae4",
              "className": "X-1",
              "subjectId": "6b352b9224b0bb8eb993bba1",
              "subjectName": "Matematika",
              "teacherId": "6b352b9224b0bb8eb993bbb2",
              "teacherUserId": "6b352b9224b0bb8eb993bbc3",
              "teacherName": "Ratna Dewi, S.Pd",
              "progress": 68,
              "status": "Draf"
            }
          ]
        }
      ]
    }
  }
  ```

#### `GET /monitoring/penilaian/classes/:classId/subjects/:subjectId/scores`
- **Path Params:** `classId`, `subjectId` (ObjectId 24 hex)
- **Query Params** (`.strict()`, opsional): `academicYearId`, `semester` (`"ganjil" | "genap"`)
- **Deskripsi:** Mengembalikan seluruh siswa yang terdaftar di kelas beserta `formativeScore` (`tugas`), `summativeScore` (`uts`), `examScore` (`uas`), `finalScore` (dari submission jika sudah dikirim, atau dihitung dengan bobot `30/35/35` jika ketiga komponen lengkap, atau `null`), dan `description` (`null` jika masih draf).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "studentId": "6b352b9224b0bb8eb993bbd4",
        "nisn": "0071234567",
        "studentName": "Budi Santoso",
        "formativeScore": 84,
        "summativeScore": 88,
        "examScore": 86,
        "finalScore": 86,
        "description": "Penguasaan materi baik."
      }
    ]
  }
  ```

#### `POST /monitoring/penilaian/reminders`
- **Request Body** (`.strict()`, minimal salah satu dari `classIds`, `teacherIds`, atau `teacherUserIds` wajib diisi):
  ```json
  {
    "academicYearId": "6b30ce95051be6c26a61910f",
    "semester": "genap",
    "classIds": ["6b352b9124b0bb8eb993bae4"],
    "teacherIds": ["6b352b9224b0bb8eb993bbb2"],
    "teacherUserIds": ["6b352b9224b0bb8eb993bbc3"],
    "message": "Pengingat input nilai semester Genap sebelum batas 30 Des 2026."
  }
  ```
- **Behavior:** Menyimpan notifikasi in-app (`type: "report_card_notify"`) untuk guru mapel (diduplikasi otomatis dari `teacherUserIds` + lookup `teacherIds`) dan wali kelas dari `classIds` tanpa mengirim email.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "homeroomNotifiedCount": 1,
      "teacherNotifiedCount": 1,
      "createdAt": "2027-01-01T03:30:00.000Z"
    }
  }
  ```

---

### 6.19b Super Service Auth (`/api/v1/super-service/auth`)

> Prefix endpoint ini berada langsung di `/api/v1/super-service/auth` (**tanpa** `:schoolSlug`).

#### `POST /api/v1/super-service/auth/login` — Publik (`super_service` only)
- **Deskripsi:** Login untuk akun `super_service` pada koleksi `vendor_admin` di DB admin.
- **Request Body** (minimal salah satu `username` atau `email` wajib diisi):
  ```json
  {
    "username": "superservice",
    "password": "password123"
  }
  ```
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "message": "Login berhasil.",
      "user": {
        "id": "6b2e5bc6507a1a9b1bfe4fa0",
        "_id": "6b2e5bc6507a1a9b1bfe4fa0",
        "username": "superservice",
        "email": "superservice@sims.id",
        "fullName": "Super Service",
        "role": "super_service"
      },
      "token": "<jwt_token>"
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `403 FORBIDDEN`

#### `POST /api/v1/super-service/auth/logout` — Publik / `super_service`
- **Deskripsi:** Mencabut (revoke) Bearer token aktif (jika dikirim pada header `Authorization`) ke `super_service_revoked_tokens` dan menghapus cookie `token`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "loggedOut": true,
      "message": "Logout berhasil."
    }
  }
  ```

#### `GET /api/v1/super-service/auth/me` — Role: `super_service`
- **Deskripsi:** Mengambil profil user `super_service` yang sedang login.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "6b2e5bc6507a1a9b1bfe4fa0",
        "_id": "6b2e5bc6507a1a9b1bfe4fa0",
        "username": "superservice",
        "email": "superservice@sims.id",
        "fullName": "Super Service",
        "role": "super_service"
      }
    }
  }
  ```
- **Error:** `401 UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 USER_NOT_FOUND`

#### `POST /api/v1/super-service/auth/change-password` — Role: `super_service`
- **Deskripsi:** Mengubah password akun `super_service` dan langsung me-revoke token aktif sehingga frontend perlu login ulang.
- **Request Body:**
  ```json
  {
    "oldPassword": "password123",
    "newPassword": "newPassword456"
  }
  ```
  - `newPassword`: `6` – `100` karakter.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "changed": true,
      "message": "Password berhasil diubah, silakan login ulang."
    }
  }
  ```

#### `GET /api/v1/super-service/schools` — Role: `super_service`
- **Deskripsi:** Mengambil daftar sekolah dari DB admin beserta `schoolSlug` yang siap dipakai sebagai `:schoolSlug` pada endpoint tenant.
- **Header:** `Authorization: Bearer <super_service_token>`
- **Query Params** (`.strict()`):
  - `page` (opsional, default `1`)
  - `limit` (opsional, `1–100`, default `50`)
  - `search` (opsional, max `100` karakter, filter nama sekolah)
  - `status` (opsional, default `"paid"`; gunakan `"all"` untuk menampilkan semua status)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc6507a1a9b1bfe4fa1",
        "name": "SMA Testing",
        "schoolSlug": "sma-testing",
        "status": "paid",
        "dbName": "sims_6b2e5bc6507a1a9b1bfe4fa1"
      }
    ],
    "meta": {
      "page": 1,
      "limit": 50,
      "total": 1
    }
  }
  ```
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_REVOKED`, `403 FORBIDDEN`
- **Error:** `400 VALIDATION_ERROR` / `INVALID_OBJECT_ID` / `INVALID_OLD_PASSWORD`, `401 UNAUTHORIZED` / `TOKEN_REVOKED`, `403 FORBIDDEN`, `404 USER_NOT_FOUND`

---

## 6b. Detail Integrasi Endpoint Baru & Pembaruan (2027-01-01)

### A. Profil Sekolah Publik (`GET /public/school-profile`) — Publik (Tanpa Login)
- **Deskripsi:** Mengambil informasi identitas dan kop publik non-sensitif untuk halaman login, favicon, dan jadwal publik tanpa memerlukan token.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "schoolId": "6b2e5bc6507a1a9b1bfe4fa1",
      "schoolName": "SMA Testing",
      "npsn": "20109999",
      "fotoProfile": "data:image/png;base64,...",
      "logo_sekolah": "data:image/png;base64,...",
      "logoPemda": "data:image/png;base64,...",
      "logoGaruda": "data:image/png;base64,...",
      "logoTutWuriHandayani": "data:image/png;base64,...",
      "nomenklaturKementerian": "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH",
      "visi": "Unggul dalam prestasi...",
      "misi": ["Meningkatkan kualitas pembelajaran..."],
      "kopBaris1": "PEMERINTAH PROVINSI DKI JAKARTA",
      "kopBaris2": "DINAS PENDIDIKAN",
      "alamatLengkap": "Jl. Pendidikan No. 1, Jakarta",
      "teleponEmailKop": "(021) 555-1234 | info@smatesting.sch.id"
    }
  }
  ```

---

### B. Pengaturan Jadwal Sekolah (`/schedule-settings`)
#### `GET /api/v1/:schoolSlug/schedule-settings` — Role: `admin`, `principal`, `teacher`, `student`
- **Deskripsi:** Mengambil hari aktif sekolah dan daftar slot jam pelajaran/istirahat. Jika belum pernah disimpan, backend mengembalikan konfigurasi default (`isDefault: true`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "activeDays": ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"],
      "slots": [
        { "label": "Jam ke-1", "startTime": "07:00", "endTime": "07:45", "isBreak": false },
        { "label": "Istirahat 1 (Pagi)", "startTime": "08:30", "endTime": "09:00", "isBreak": true }
      ],
      "isDefault": false,
      "updatedAt": "2027-01-01T04:00:00.000Z"
    }
  }
  ```

#### `PUT /api/v1/:schoolSlug/schedule-settings` — Role: `admin`
- **Request Body:**
  ```json
  {
    "activeDays": ["senin", "selasa", "rabu", "kamis", "jumat"],
    "slots": [
      { "label": "Jam ke-1", "startTime": "07:00", "endTime": "07:45", "isBreak": false },
      { "label": "Istirahat 1 (Pagi)", "startTime": "08:30", "endTime": "09:00", "isBreak": true },
      { "label": "Istirahat 2 (Ishoma)", "startTime": "12:00", "endTime": "12:30", "isBreak": true }
    ]
  }
  ```
- **Aturan Validasi:**
  - `activeDays`: minimal 1 hari, tanpa duplikat (`senin` s/d `sabtu`).
  - `slots`: format jam `HH:mm`, `startTime < endTime`, dan tidak boleh ada slot yang bertumpuk (`400 SLOT_OVERLAP`).
  - Setelah disimpan, `POST /schedules`, `POST /schedules/bulk`, dan `PATCH /schedules/:id` akan memvalidasi hari (`400 INACTIVE_SCHOOL_DAY`) dan melarang jadwal bertumpuk dengan slot `isBreak: true` (`400 SCHEDULE_IN_BREAK_SLOT`).

---

### C. Master Ruang (`/rooms`) & Field `roomId` / `room` pada `/schedules`
#### `GET /api/v1/:schoolSlug/rooms` — Role: `admin`, `principal`, `teacher`, `student`
- **Query Params:** `page`, `limit`, `type` (`kelas` | `lab` | `lapangan` | `aula` | `lainnya`), `isActive` (`"true"` | `"false"`), `search`.

#### `POST /api/v1/:schoolSlug/rooms` — Role: `admin`
- **Request Body:**
  ```json
  {
    "name": "Lab Komputer 1",
    "code": "LAB-KOM-1",
    "capacity": 36,
    "type": "lab",
    "isActive": true
  }
  ```
- **Response `201`:** Mengembalikan objek ruang dengan `id`, `name`, `code`, `capacity`, `type`, `isActive`.
- **Error:** `409 ROOM_ALREADY_EXISTS`.

#### `PATCH /api/v1/:schoolSlug/rooms/:id` & `DELETE /api/v1/:schoolSlug/rooms/:id` — Role: `admin`
- Mengubah atau menghapus data master ruang.

#### Pembaruan `/schedules` (Field `roomId` & `room` + `POST /schedules/bulk`)
- **`POST /schedules` & `PATCH /schedules/:id`:** Kini menerima field opsional `roomId` (ObjectId dari `/rooms`) dan/atau `room` (string nama ruang, maks 100 karakter). Jika `roomId` diisi dan `room` dikosongkan, `room` otomatis diisi dari `rooms.name`. Bentrok ruangan pada hari & jam yang sama akan ditolak dengan `409 SCHEDULE_CONFLICT`.
- **`GET /schedules`:** Mendukung filter query tambahan `roomId`, `room`, dan `search`.
- **`POST /api/v1/:schoolSlug/schedules/bulk` — Role: `admin`:**
  - **Request Body** (maks `200` item):
    ```json
    {
      "items": [
        {
          "academicYearId": "6b2e5bc6507a1a9b1bfe4fa2",
          "semester": "ganjil",
          "classId": "6b2e5bc6507a1a9b1bfe4fa3",
          "subjectId": "6b2e5bc6507a1a9b1bfe4fa4",
          "teacherId": "6b2e5bc6507a1a9b1bfe4fa5",
          "roomId": "6b2e5bc6507a1a9b1bfe4fa6",
          "day": "senin",
          "startTime": "07:00",
          "endTime": "07:45"
        }
      ]
    }
    ```
  - **Response `200` (Partial Success):**
    ```json
    {
      "success": true,
      "data": {
        "created": [ { "id": "...", "day": "senin", "room": "Lab Komputer 1" } ],
        "failed": [
          {
            "index": 1,
            "code": "SCHEDULE_CONFLICT",
            "message": "Jadwal bentrok untuk ruang yang sama pada hari senin (07:00-07:45).",
            "item": { ... }
          }
        ],
        "summary": {
          "total": 2,
          "createdCount": 1,
          "failedCount": 1
        }
      }
    }
    ```

---

### D. Ekspor Rekap Absensi (`GET /attendances/export`) — Role: `admin`, `principal`, `teacher`
- **Query Params:**
  - `format`: `"xlsx"` (default) atau `"csv"`
  - `classId`, `academicYearId`, `semester` (`ganjil` | `genap`), `date` (`YYYY-MM-DD`), `startDate`, `endDate`, `status` (`hadir` | `izin` | `sakit` | `alpa`).
- **Response `200`:** File binary stream dengan header `Content-Disposition: attachment; filename="rekap-absensi-YYYY-MM-DD.xlsx"` (atau `.csv`).
- **Catatan Role:** `teacher` hanya dapat mengekspor data kelas yang ia walikan (`403 FORBIDDEN` jika meminta `classId` lain).

---

### E. Hapus Akun (`DELETE /accounts/:id`) — Role: `admin`
- **Deskripsi:** Menghapus permanen (*hard delete*) akun user dan seluruh `auth_tokens` miliknya.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": { "deleted": true, "id": "6b2e5bc6507a1a9b1bfe4fa9" }
  }
  ```
- **Error:** `400 CANNOT_DELETE_SELF` (tidak dapat menghapus akun yang sedang dipakai login), `404 ACCOUNT_NOT_FOUND`.

---

### F. Kenaikan Kelas & Kelulusan Massal (`POST /promotions/batch`) — Role: `admin`
- **Request Body** (maks `500` siswa):
  ```json
  {
    "sourceAcademicYearId": "6b2e5bc6507a1a9b1bfe4fa2",
    "targetAcademicYearId": "6b2e5bc6507a1a9b1bfe4fb0",
    "defaultGraduationDate": "2027-06-15",
    "items": [
      {
        "studentId": "6b2e5bc6507a1a9b1bfe4fc1",
        "decision": "naik_kelas",
        "targetClassId": "6b2e5bc6507a1a9b1bfe4fd1"
      },
      {
        "studentId": "6b2e5bc6507a1a9b1bfe4fc2",
        "decision": "lulus",
        "graduationDate": "2027-06-15",
        "notes": "Lulus dengan predikat baik"
      }
    ]
  }
  ```
- **Perilaku Otomatis:**
  - `naik_kelas` / `tinggal_kelas`: otomatis melakukan *upsert* ke `enrollments` pada `targetAcademicYearId` & `targetClassId`.
  - `lulus`: otomatis mengisi `students.graduation` (`status: "graduated"`) menggunakan kelas siswa pada `sourceAcademicYearId` sehingga siswa langsung muncul di modul `/alumni`.
- **Response `200`:** `{ processed: [...], failed: [...], summary: { total, processedCount, failedCount } }`.

---

### G. Mutasi Siswa (`/student-mutations`)
- **`GET /api/v1/:schoolSlug/student-mutations` (`admin`, `principal`):** Query `page`, `limit`, `studentId`, `academicYearId`, `type` (`masuk` | `keluar` | `pindah_kelas`), `startDate`, `endDate`, `search`.
- **`POST /api/v1/:schoolSlug/student-mutations` (`admin`):**
  ```json
  {
    "studentId": "6b2e5bc6507a1a9b1bfe4fc1",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa2",
    "type": "pindah_kelas",
    "mutationDate": "2027-01-10",
    "fromClassId": "6b2e5bc6507a1a9b1bfe4fd1",
    "toClassId": "6b2e5bc6507a1a9b1bfe4fd2",
    "letterNumber": "421/102/MUT/2027",
    "reason": "Penyesuaian jurusan"
  }
  ```
  - Otomatis menyinkronkan status siswa & user (`keluar` -> `"inactive"`, `masuk` -> `"active"`) serta memperbarui `enrollments` bila `toClassId` diisi pada mutasi `masuk` / `pindah_kelas`.
- **`PATCH /student-mutations/:id/status` (`admin`):** Body `{ status: "draft" | "pending" | "approved" | "rejected", letterNumber?, notes? }`. Saat `status === "approved"`, otomatis menyinkronkan `students`/`users` (`keluar` -> `"inactive"`, `masuk` -> `"active"`) dan `enrollments` (`masuk` / `pindah_kelas`).
- **`GET /student-mutations/:id/print` (`admin`, `principal`):** Mengembalikan detail mutasi ditambah objek `school` (kop surat & logo) dan `administration` (`principalName`, `principalNip`) siap cetak A4.
- **`PATCH /student-mutations/:id` & `DELETE /student-mutations/:id` (`admin`).**

---

### H. Pengeluaran Operasional Sekolah (`/expenses`)
> Catatan: `/invoices` tetap bersifat **read-only** karena berasal dari Admin DB (tagihan platform SaaS). Pengeluaran operasional internal sekolah dicatat melalui `/expenses` di database tenant.
- **`GET /api/v1/:schoolSlug/expenses` (`admin`, `principal`):** Query `page`, `limit`, `category` (`operasional` | `sarpras` | `gaji_honor` | `kegiatan` | `lainnya`), `startDate`, `endDate`, `search`.
- **`GET /api/v1/:schoolSlug/expenses/:id` (`admin`, `principal`).**
- **`POST /api/v1/:schoolSlug/expenses` (`admin`):**
  ```json
  {
    "title": "Pembelian Kertas & ATK Ujian",
    "category": "operasional",
    "amount": 1500000,
    "expenseDate": "2027-01-10",
    "vendor": "Toko Makmur",
    "referenceNumber": "INV-ATK-001",
    "notes": "Untuk kebutuhan PTS"
  }
  ```
- **`PATCH /expenses/:id` & `DELETE /expenses/:id` (`admin`).**

---

## 7. Happy Path Flow per Role

1. **`admin`:** Login → Setup `academic-years` (aktif) & `subjects` → Tambah `teachers` & `students` → Buat `classes` → Set `homeroom` → Enroll `students` ke kelas → Buat `schedules` → Kelola `accounts` / `invoices` / `announcements` → Luluskan siswa (`POST /alumni`), lengkapi no. ijazah/SKL (`PATCH /alumni/:studentId`), & cetak SKL/Ijazah (`GET|POST /alumni/:studentId/print`).
2. **`principal`:** Login → Buka `GET /principal/dashboard-summary` → Monitoring `teachers` (`GET /teachers`, `GET /teachers/:id`), `schedules`, `attendances`, `grades`, `journals`, `alumni` (termasuk `GET|POST /alumni/:studentId/print`) → Kelola `announcements`.
3. **`teacher`:** Login (NIP/email + `ddmmyy`) → Cek `mustSetPassword` → `POST /auth/first-login-change` → Lihat `GET /schedules` → Isi `POST /journals` & `POST /grades` → (Jika wali kelas) isi `POST /attendances` → Ambil kelas tujuan via `GET /announcements/targets` & kirim pengumuman kelas via `POST /announcements` → Baca `GET /announcements`.
4. **`student`:** Login (NISN + `ddmmyy`) → Cek `mustSetPassword` → `POST /auth/first-login-change` → Buka `GET /student/portal` (atau detail via `GET /schedules`, `/attendances`, `/grades`, `/announcements`).
5. **Publik:** Buka `GET /public/schedule` tanpa token.
6. **`super_service`:** Login via `POST /api/v1/super-service/auth/login` → Cek profil via `GET /api/v1/super-service/auth/me` → Kelola profil sekolah (`GET /school-profile`, `PUT|PATCH /school-profile`, `POST|PUT|PATCH /school-profile/foto`, `POST|PUT|PATCH /school-profile/logo`) pada `:schoolSlug` → Ganti password (`POST /api/v1/super-service/auth/change-password`) atau `POST /api/v1/super-service/auth/logout`.

---

## 8. Daftar Error Code & Troubleshooting

| HTTP | Code | Penyebab & Penanganan di FE |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload/query/params tidak valid (Zod). Tampilkan `error.message` pada form. |
| `400` | `INVALID_OBJECT_ID` | ID pada URL/body bukan 24 karakter hex yang valid. |
| `400` | `INVALID_JSON` | Body JSON rusak / salah format. |
| `400` | `TARGET_CLASSES_REQUIRED` / `TARGET_ROLES_REQUIRED` | Guru wajib mengirim `targetClassIds`, atau admin/principal belum mengisi `targetRoles`/`targetClassIds`. |
| `400` | `FILE_REQUIRED` / `INVALID_IMAGE_TYPE` / `FILE_TOO_LARGE` | File gambar tidak dikirim, format bukan `.jpg`/`.jpeg`/`.png`/`.webp`, atau ukuran melebihi 2 MB. |
| `400` | `INVALID_OLD_PASSWORD` | Password lama pada endpoint ganti password tidak cocok. |
| `400` | `CANNOT_DELETE_SELF` | Admin mencoba menghapus akunnya sendiri via `DELETE /accounts/:id`. |
| `400` | `SLOT_OVERLAP` / `INACTIVE_SCHOOL_DAY` / `SCHEDULE_IN_BREAK_SLOT` | Konfigurasi slot jadwal bertumpuk, atau jadwal dibuat pada hari nonaktif / jam istirahat `schedule-settings`. |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_REVOKED` | Token kosong/expired/tidak valid/sudah logout. Jalankan `POST /auth/refresh` (tenant) atau login ulang (`super_service`). |
| `403` | `TENANT_MISMATCH` | Token sekolah A dipakai di URL `:schoolSlug` sekolah B. Bersihkan session sekolah tersebut dan login ulang. |
| `403` | `FORBIDDEN` / `CLASS_ACCESS_DENIED` / `FORBIDDEN_TARGET_ROLE` | Role atau kepemilikan data tidak diizinkan (misal guru input nilai di luar jadwalnya, atau mengirim pengumuman ke kelas yang tidak diwalikan/diampu). |
| `404` | `TENANT_NOT_FOUND` | `:schoolSlug` tidak ditemukan atau status sekolah belum `"paid"`. |
| `404` | `*_NOT_FOUND` | Resource tidak ditemukan (`ALUMNI_NOT_FOUND`, `STUDENT_NOT_FOUND`, `CLASS_NOT_FOUND`, dll.). |
| `409` | `SCHEDULE_CONFLICT` | Jadwal bentrok kelas atau guru di hari/tahun/semester yang sama. |
| `409` | `ALREADY_GRADUATED` / `DUPLICATE_CERTIFICATE_NUMBER` | Siswa sudah berstatus lulus, atau nomor ijazah/SKL sudah dipakai alumni lain. |
| `409` | `DUPLICATE_JOURNAL` / `DUPLICATE_DATA` | Melanggar unique constraint (misal jurnal sudah diisi untuk jadwal & tanggal tersebut, atau NISN/NIP/kode mapel duplikat). |
| `500` | `INTERNAL_SERVER_ERROR` | Error tak terduga di server. |

### Catatan CORS
- Origin `localhost` / `127.0.0.1` pada port berapa pun diizinkan otomatis di backend.
- Jika Frontend di-deploy ke domain baru, pastikan domain tersebut didaftarkan di `src/utils/origin.ts` (`allowedOrigins`).
