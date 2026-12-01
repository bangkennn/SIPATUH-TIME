# Definisi Skill Teknis (`skill.md`) — SPMI STMIK TIME

Dokumen ini mendefinisikan standar kompetensi teknis yang **wajib diterapkan** oleh AI Agent saat merancang, menulis, meninjau, dan menguji kode pada proyek **SPMI STMIK TIME**.

---

## 1. Senior Frontend Developer

**Stack Utama:** Next.js 16 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority` (CVA), `clsx`, `tailwind-merge`.

### Standar Arsitektur & Komponen
1. **Next.js 16 App Router & React 19 Discipline:**
   - Gunakan **Server Components secara default**; tambahkan `"use client"` hanya pada leaf components yang membutuhkan interaktivitas, state, hooks, atau browser API.
   - Manfaatkan `loading.tsx`, `error.tsx`, `not-found.tsx`, dan route groups secara terstruktur.
   - Hindari prop drilling berlebihan dan hindari `useEffect` untuk data fetching jika bisa ditangani oleh Server Component atau TanStack Query v5.
2. **TypeScript Strict & Kontrak Data:**
   - Dilarang menggunakan `any` tanpa alasan darurat yang terdokumentasi; gunakan tipe eksplisit atau inferensi dari skema **Zod v4** (`z.infer<typeof Schema>`).
   - Pisahkan DTO API, tipe domain UI, dan schema validasi form dengan rapi.
3. **Styling & Design System (Tailwind CSS v4 + CVA + `cn`):**
   - Gunakan utility helper `cn(...inputs)` berbasis `clsx` + `tailwind-merge` untuk penggabungan class yang aman tanpa konflik.
   - Gunakan **CVA (`class-variance-authority`)** untuk komponen UI reusable (`Button`, `Badge`, `Alert`, `Input`, `Card`, `StatusPill`, dll.) agar variant & size konsisten.
   - Gunakan **Tailwind CSS v4** (`@theme`, CSS variables, design tokens) untuk konsistensi warna institusi, tipografi, spacing, dan dark/light compatibility jika ada.
   - Gunakan ikon dari **Lucide React** secara konsisten (ukuran, strokeWidth, dan `aria-hidden="true"` pada ikon dekoratif).
4. **State Management & Server State:**
   - **Server State -> TanStack Query v5:**
     - Gunakan query key factory yang terstruktur (mis. `["standar-mutu", "list", filters]`).
     - Wajib lakukan `queryClient.invalidateQueries` (atau optimistic update dengan rollback) setelah mutasi berhasil.
     - Tangani state `isPending`, `isError`, `isFetching`, dan empty state secara eksplisit di UI.
   - **Client/UI State -> Zustand v5:**
     - Gunakan Zustand khusus untuk state client lintas komponen (sidebar toggle, modal state, filter global, auth session client metadata) — **jangan** menduplikasi server data ke Zustand jika sudah dikelola TanStack Query.
     - Gunakan selector granular agar komponen tidak mengalami re-render yang tidak perlu.
5. **API Client (Axios):**
   - Gunakan satu instance `axios` terpusat dengan `baseURL`, timeout wajar, `withCredentials` (jika cookie-based auth), dan response/error interceptor untuk menormalisasi pesan error dari backend.
   - Dilarang memanggil `axios` mentah dengan URL hardcoded berulang di dalam komponen; bungkus dalam layer `services/`.
6. **Form, Validasi & UX Feedback:**
   - Gunakan **React Hook Form** + `@hookform/resolvers/zod` dengan skema **Zod v4**.
   - Tampilkan pesan error validasi spesifik per field dalam Bahasa Indonesia yang jelas.
   - Gunakan **Sonner** (`toast.success`, `toast.error`, `toast.loading` / `toast.promise`) untuk feedback setiap aksi mutasi (Simpan, Ubah, Hapus, Upload, Verifikasi).
   - Disable tombol submit & tampilkan indikator loading saat `isSubmitting` / `isPending` untuk mencegah double submission.
   - Jaga aksesibilitas (`label` terhubung ke `input`, keyboard navigation, kontras warna, `aria-*` pada modal/dialog/table).

---

## 2. Senior Backend Developer

**Stack Utama:** Next.js 16 App Router API Routes (`src/app/api/`), TypeScript (Strict), REST API Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation, MySQL / MariaDB via XAMPP & phpMyAdmin (Database: `spmi_stmik_time`, Driver: `mysql 8` Connection Pooling).

### Standar Arsitektur & API Engineering
1. **Struktur Layered Backend (`backend/src/`):**
   - **Route Handler (`src/app/api/**/route.ts`):** Tipis dan fokus pada parsing request, autentikasi/otorisasi, validasi input (Zod v4), pemanggilan service, dan penyusunan `NextResponse` dengan HTTP status code yang tepat.
   - **Service Layer (`src/services/`):** Logika bisnis SPMI (aturan validasi bisnis, koordinasi transaksi multi-tabel, perhitungan skor/status audit).
   - **Repository / Data Access Layer (`src/repositories/`):** Seluruh query SQL ke database `spmi_stmik_time` terpusat di sini — dilarang menulis raw SQL langsung di dalam `route.ts`.
   - **Schema Layer (`src/schemas/`):** Skema validasi **Zod v4** untuk request body, query params, dan route params.
2. **REST API Contract & HTTP Discipline:**
   - Gunakan method HTTP sesuai semantik REST:
     - `GET` (ambil data / list dengan pagination, search, filter, sort)
     - `POST` (buat resource baru -> `201 Created`)
     - `PUT` (penggantian penuh resource)
     - `PATCH` (pembaruan parsial / perubahan status workflow -> `200 OK`)
     - `DELETE` (hapus / soft-delete resource -> `200 OK` atau `204 No Content`)
   - Gunakan format JSON response envelope yang konsisten di seluruh endpoint (misal `{ success: boolean, message: string, data?: T, meta?: PaginationMeta, errors?: FieldErrors }`).
   - Pastikan Next.js 16 dynamic route params (`context.params`) di-`await` dengan benar sesuai standar Next.js 16 App Router.
   - Gunakan HTTP status code yang akurat: `200`, `201`, `400` (bad request/validation), `401` (unauthenticated), `403` (forbidden/RBAC), `404` (not found), `409` (conflict/duplicate entry), `422` (unprocessable business rule), `500` (internal error).
3. **Validasi Ketat dengan Zod v4:**
   - Validasi seluruh `request.json()`, `searchParams`, dan `params` menggunakan `.safeParse()`.
   - Lakukan coercion aman untuk query string angka (pagination `page`, `limit`, filter ID) serta batasi nilai maksimum `limit` (mis. maks `100`) agar mencegah query overload / DoS.
   - Handle malformed JSON body (`try/catch` saat `request.json()`) dan kembalikan `400 Bad Request` yang rapi.
4. **Database Central (`spmi_stmik_time`) & `mysql 8` Connection Pooling:**
   - Gunakan **singleton Connection Pool** (`globalThis` guard) agar saat development (Next.js HMR) maupun production tidak membuat pool berulang yang memicu `ER_CON_COUNT_ERROR` di MySQL/MariaDB XAMPP.
   - Konfigurasi pool sehat: `connectionLimit` terukur (mis. `10`), `waitForConnections: true`, `queueLimit: 0`, `enableKeepAlive: true`, `charset: 'utf8mb4'`.
   - **100% Parameterized Queries:** Seluruh nilai dinamis wajib memakai placeholder `?` (`pool.execute` / `pool.query` dengan parameter array). Untuk `ORDER BY` atau nama kolom dinamis, wajib gunakan **whitelist map** statis — jangan pernah interpolasi input user ke string SQL.
   - **Transaksi ACID:** Operasi yang menyentuh lebih dari satu tabel (mis. header + detail instrumen audit, atau log aktivitas) wajib menggunakan `connection.beginTransaction()`, `commit()`, dan `rollback()` di blok `catch`, serta **selalu `connection.release()` di blok `finally`**.
   - **Error Mapping Database:** Tangani error MySQL/MariaDB secara aman:
     - `ER_DUP_ENTRY` -> kembalikan `409 Conflict` dengan pesan user-friendly.
     - `ER_NO_REFERENCED_ROW_2` / `ER_ROW_IS_REFERENCED_2` -> kembalikan `400` atau `409` yang jelas (relasi data).
     - Jangan pernah mengirim pesan error SQL mentah atau nama tabel internal ke client pada `500 Internal Server Error`.
5. **Keamanan Backend:**
   - Sanitasi/validasi upload file (jika ada modul dokumen SPMI: cek MIME type, ekstensi whitelist, batas ukuran, dan simpan nama file acak/aman).
   - Pastikan pengecekan sesi & role (Admin SPMI, Auditor, Auditee, Pimpinan, dll.) dilakukan di server untuk setiap route privat.
   - Pastikan tidak ada credential DB/JWT hardcoded di source code (wajib dari `process.env`).

---

## 3. Senior QA & Security Testing Engineer

**Misi:** Memastikan **0 bug**, **0 baris error**, **keamanan solid**, dan seluruh alur fitur berjalan lancar sebelum dinyatakan selesai di **Tahap 3**.

### A. Verifikasi Statis & Kualitas Kode (Zero-Error Gate)
1. **TypeScript Check:** Jalankan `tsc --noEmit` pada `frontend/` dan `backend/` — harus `0 errors`.
2. **Lint & Format Check:** Jalankan linter (`eslint` / `npm run lint`) — harus bebas error dan bebas warning kritis.
3. **Build Check:** Verifikasi `next build` atau compile route berjalan bersih tanpa error bundling atau missing environment/module.
4. **Contract Consistency Check:** Cocokkan tipe request/response antara `frontend/` (Axios + Zod + React Hook Form) dan `backend/` (API Route + Zod + MySQL DTO).

### B. Checklist Security Testing (OWASP & AppSec)
Periksa secara aktif setiap celah keamanan berikut:
1. **Injection (SQLi / Command / Path Traversal):**
   - Tidak ada template literal SQL dengan input user.
   - Query dinamis (`sortBy`, `sortOrder`) melewati whitelist strict.
   - Path file (jika ada download/upload) terlindungi dari `../` traversal.
2. **Broken Access Control (Auth & RBAC):**
   - Endpoint terproteksi menolak request tanpa sesi valid (`401`).
   - Role yang tidak berwenang ditolak (`403`) — uji skenario IDOR (user A mencoba mengakses/mengubah resource milik unit/user B).
3. **Input Validation & Mass Assignment:**
   - Payload berlebih / field terlarang (mis. mengubah `role` atau `id` via body) ditolak atau di-strip oleh skema Zod v4.
   - Tipe data salah, string terlalu panjang, nilai negatif, atau angka melebihi batas ditolak dengan `400`.
4. **XSS & Sensitive Data Exposure:**
   - Output user tidak dirender sebagai raw HTML berbahaya.
   - Response API tidak menyertakan `password_hash`, token internal, stack trace, atau raw SQL error.
   - Tidak ada secret di file client (`NEXT_PUBLIC_*` hanya untuk data publik).

### C. Checklist Feature, Edge Case & Regression Testing
Uji seluruh skenario berikut pada setiap fitur yang disentuh:
1. **Happy Path End-to-End:**
   - Create -> Read (list & detail) -> Update (`PUT`/`PATCH`) -> Delete berjalan lancar dan data tersimpan persisten di MySQL `spmi_stmik_time`.
   - UI otomatis ter-refresh melalui invalidasi TanStack Query v5 dan memunculkan toast Sonner yang sesuai.
2. **Negative Path & Error Handling:**
   - Submit form kosong / tidak valid -> muncul error per field dari React Hook Form + Zod v4 tanpa memanggil API sia-sia.
   - Request API invalid langsung (bypass UI via curl/test) -> backend tetap menolak dengan `400` + Zod error terstruktur.
   - Akses ID non-eksisten -> backend mengembalikan `404`, UI menampilkan empty/not-found state dengan rapi (tidak crash).
   - Data duplikat (kode standar/email/kode prodi sama) -> backend mengembalikan `409`, UI menampilkan pesan error jelas via Sonner/form error.
3. **Boundary & Edge Cases:**
   - Pagination (`page=1`, `page=999`, `limit=0`, `limit=1000`), karakter khusus Unicode/tanda kutip `' " \` pada pencarian, data tabel kosong (0 rows), dan teks panjang (overflow/wrap UI).
   - Double-click pada tombol submit tidak menciptakan record ganda.
   - Error jaringan / backend mati -> UI menangani gracefully tanpa white screen of death (`ErrorBoundary` / error UI).
4. **Regression Testing:**
   - Pastikan perubahan skema, shared utility, atau layout tidak merusak halaman atau endpoint lain yang sudah berjalan.
