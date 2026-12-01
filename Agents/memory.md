# Memori Persisten AI Agent (`memory.md`) — SPMI STMIK TIME

Dokumen ini adalah **memori jangka panjang AI Agent**.
- **WAJIB dibaca** pada setiap awal chat sebelum melakukan analisis apa pun.
- **WAJIB diperbarui** pada akhir setiap **Tahap 3** setelah perubahan selesai diverifikasi dan diuji.

---

## 1. Identitas Proyek & Tech Stack Acuan

- **Nama Proyek:** SPMI STMIK TIME (Sistem Penjaminan Mutu Internal STMIK TIME)
- **Root Path:** `d:\Code App\SPMI_STMIK_TIME`
- **Arsitektur:** Root Monorepo (NPM Workspaces) mengelola `frontend/` dan `backend/`
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Backend:** Next.js 16 App Router API Routes (`src/app/api/`), TypeScript, REST API Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation
- **Database Sentral:** MySQL / MariaDB via XAMPP & phpMyAdmin — Database: `spmi_stmik_time`, Driver: `mysql 8` (Connection Pooling)

---

## 2. Status Struktur Repositori Terkini

Status terakhir diperiksa pada **2026-12-01**:
- **Root Monorepo:** `package.json` (NPM Workspaces: `frontend`, `backend`), `package-lock.json`, `.gitignore`, `node_modules/`
- **Tata Kelola AI Agent:** `AGENTS.md`, `Agents/` (`rules.md`, `agent.md`, `memory.md`), `.agent/` (`workflow.md`, `skill.md`, `rules/mandatory-rules.md`, `skills/spmi-engineering-qa/SKILL.md`)
- **Frontend (`frontend/` — `@spmi/frontend`, port `3000`):**
  - `package.json`, `tsconfig.json`, `next.config.ts` (rewrite `/api/*` → `BACKEND_INTERNAL_URL`), `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `.env.local`
  - `img/` (`Logo.png`, `STMIK TIME HORIZONTAL.png`)
  - `src/proxy.ts` (Next.js 16 proxy/middleware proteksi sesi & RBAC per `groups`), `src/lib/jwt-edge.ts`, `src/lib/axios.ts`, `src/lib/utils.ts`
  - `src/services/auth.service.ts`, `src/services/admin.service.ts`, `src/stores/auth.store.ts`, `src/stores/ui.store.ts` (Zustand v5), `src/schemas/auth.schema.ts`, `src/schemas/admin.schema.ts` (Zod v4), `src/config/navigation.ts`
  - `src/components/providers/QueryProvider.tsx` (TanStack Query v5), `src/components/ui/` (`button.tsx`, `input.tsx`, `modal.tsx`), `src/components/auth/LoginCard.tsx`, `src/components/layout/` (`PortalShell.tsx`, `PortalSidebar.tsx`, `PortalNavbar.tsx`, `PortalFooter.tsx`), `src/components/dashboard/DashboardPlaceholder.tsx`, `src/components/admin/` (`GroupsManager.tsx`, `UsersManager.tsx`)
  - `src/app/` (`layout.tsx`, `globals.css`, `page.tsx`, `login/page.tsx`, `(portal)/layout.tsx`, `(portal)/admin/dashboard/page.tsx`, `(portal)/admin/users/page.tsx`, `(portal)/admin/groups/page.tsx`, `(portal)/auditor/dashboard/page.tsx`, `(portal)/auditee/dashboard/page.tsx`, `(portal)/pimpinan/dashboard/page.tsx`)
  - Paket terpasang: `next@16.4.6`, `react@19.3.1`, `react-dom@19.3.1`, `typescript@5.9.3`, `tailwindcss@4.3.5`, `@tailwindcss/postcss@4.3.5`, `lucide-react@0.500.0`, `sonner@2.0.8`, `@tanstack/react-query@5.108.4`, `axios@1.21.1`, `zustand@5.1.0`, `react-hook-form@7.92.0`, `@hookform/resolvers@5.9.2`, `zod@4.6.7`, `jose@6.2.19`, `class-variance-authority@0.7.1`, `clsx@2.1.1`, `tailwind-merge@3.7.2`, `eslint@9.39.5`, `eslint-config-next@16.4.6`
- **Backend (`backend/` — `@spmi/backend`, port `3001`):**
  - `package.json` (`db:seed`), `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.env.example`, `.env.local`
  - `database/001_auth_schema.sql`, `database/seed.mjs` (database `spmi_stmik_time` dengan tabel `roles`, `users`, `user_roles`)
  - `src/lib/db.ts` (singleton `mysql2/promise` pool), `src/lib/jwt.ts` (`jose` HS256 + `groups` & `redirectTo`), `src/lib/password.ts` (`bcryptjs`), `src/lib/api-response.ts`, `src/lib/auth-guard.ts` (`requireAdminSession`)
  - `src/schemas/` (`auth.schema.ts`, `admin.schema.ts` — Zod v4), `src/repositories/` (`auth.repository.ts`, `admin-groups.repository.ts`, `admin-users.repository.ts`), `src/services/auth.service.ts`
  - `src/app/api/health/route.ts`, `src/app/api/auth/` (`login/route.ts`, `me/route.ts`, `logout/route.ts`), `src/app/api/admin/groups/` (`route.ts`, `[id]/route.ts`), `src/app/api/admin/users/` (`route.ts`, `[id]/route.ts`, `[id]/password/route.ts`)
  - Paket terpasang: `next@16.4.6`, `react@19.3.1`, `react-dom@19.3.1`, `typescript@5.9.3`, `zod@4.6.7`, `mysql2@3.26.0`, `jose@6.2.19`, `bcryptjs@3.0.3`, `@types/bcryptjs@2.4.6`, `eslint@9.39.5`, `eslint-config-next@16.4.6`

---

## 3. Keputusan Arsitektur & Konvensi Penting (ADR)

| Tanggal | Keputusan | Alasan / Catatan |
| :--- | :--- | :--- |
| 2026-12-01 | Penerapan sistem tata kelola AI Agent (`Agents/` + `.agent/` + `AGENTS.md`) dengan siklus wajib 3 Tahap | Menjamin setiap perubahan diawali analisis Before–After, disetujui user terlebih dahulu, dan diakhiri verifikasi zero-error, keamanan, serta QA testing. |
| 2026-12-01 | Driver MySQL 8 menggunakan `mysql2` (`mysql2/promise` pool) serta pemisahan port dev (`frontend`: `3000`, `backend`: `3001`) | `mysql2` mendukung protokol autentikasi MySQL 8 & MariaDB (`caching_sha2_password`) serta connection pooling native; pemisahan port menghindari bentrok dua server Next.js saat pengembangan lokal. |
| 2026-12-01 | Menjalankan CLI npm dengan `npm.cmd` pada terminal PowerShell Windows | Execution policy sistem memblokir `npm.ps1`, sehingga perintah npm dijalankan via `npm.cmd`. |
| 2026-12-01 | Autentikasi menggunakan RESTful API sendiri (`backend/src/app/api/auth/*`) berbasis JWT (`jose` HS256) dengan claim `groups` & `redirectTo` dari tabel MySQL `roles` & `user_roles` | Mendukung role dinamis yang bisa ditambah lewat Panel Admin serta redirect otomatis ke `default_route` masing-masing role (`ADMIN_SPMI`, `AUDITOR`, `AUDITEE`, `PIMPINAN`). |
| 2026-12-01 | Konvensi `frontend/src/proxy.ts` + Next.js rewrite `/api/*` → `http://localhost:3001/api/*` | Mengikuti standar Next.js 16 (pengganti `middleware.ts`) dan menjaga cookie `httpOnly` `simpati_token` berada pada origin yang sama tanpa error CORS. |
| 2026-12-01 | Route group `(portal)` dengan `PortalShell` (`PortalSidebar` kategori/menu/sub-menu, `PortalNavbar`, `PortalFooter`) | Menyeragamkan seluruh halaman dalam pasca-login tanpa mengubah URL, memudahkan penambahan halaman modul & role baru secara DRY. |

---

## 4. Log Riwayat Perubahan (Changelog)

> Format entri baru (tambahkan entri terbaru di paling atas bagian ini):
> `### [YYYY-MM-DD] — <Judul Singkat Perubahan>`
> - **Ringkasan:** ...
> - **File Terkait:** ...
> - **Dampak DB/API/UI:** ...
> - **Verifikasi & QA:** ...

### [2026-12-01] — Penyeragaman Pola Route Audit menjadi `/audit/[role]/dashboard`
- **Ringkasan:** Memindahkan seluruh rute Audit ke bawah prefix `/audit/` (`/audit/admin/dashboard`, `/audit/admin/users`, `/audit/admin/groups`, `/audit/auditor/dashboard`, `/audit/auditee/dashboard`, `/audit/pimpinan/dashboard`), menambahkan rute dinamis `/audit/[role]/dashboard` untuk role baru yang ditambahkan dari menu Groups, memperbarui proteksi RBAC di `proxy.ts`, memperbarui navigasi sidebar & `seed.mjs`, serta memperbarui `default_route` role bawaan di database `spmi_stmik_time`.
- **File Terkait:**
  - `frontend/src/app/(portal)/audit/` (`admin/dashboard/page.tsx`, `admin/users/page.tsx`, `admin/groups/page.tsx`, `auditor/dashboard/page.tsx`, `auditee/dashboard/page.tsx`, `pimpinan/dashboard/page.tsx`, `[role]/dashboard/page.tsx`)
  - `frontend/src/proxy.ts`, `frontend/src/config/navigation.ts`, `frontend/src/components/layout/PortalSidebar.tsx`, `frontend/src/components/admin/GroupsManager.tsx`, `frontend/src/schemas/admin.schema.ts`
  - `backend/database/seed.mjs`
- **Dampak DB/API/UI:** Seluruh halaman Audit kini memakai pola `/audit/[role]/...` sejajar dengan `/survey/admin/dashboard`; `ADMIN_SPMI` di tabel `roles` diperbarui ke `/audit/admin/dashboard`; akun Survey diblokir mengakses `/audit/*`.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build` kedua workspace lulus `0` error.

### [2026-12-01] — Routing Dinamis Survey Administrator ke `/survey/admin/dashboard`
- **Ringkasan:** Memperbarui `survey-auth.service.ts` untuk men-decode payload JWT kampus (`token` → `upn`, `groups`); jika `groups` kampus memuat `"administrator"`, pengguna diarahkan ke `/survey/admin/dashboard` dengan group `["SURVEY", "SURVEY_ADMIN"]` dan tampilan layout Portal SIPATUH yang identik dengan Dashboard Admin Audit.
- **File Terkait:**
  - `backend/src/services/survey-auth.service.ts`
  - `frontend/src/proxy.ts`, `frontend/src/config/navigation.ts`, `frontend/src/components/layout/PortalSidebar.tsx`
  - `frontend/src/app/(portal)/survey/admin/dashboard/page.tsx`
- **Dampak DB/API/UI:** Login Survey dengan akun ber-group `administrator` masuk ke `/survey/admin/dashboard` (Sidebar + Navbar + Dashboard bersih + Footer); akun Survey non-administrator tetap ke `/survey/dashboard` dan tidak dapat mengakses `/survey/admin/*`.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build` kedua workspace lulus `0` error.

### [2026-12-01] — Security Hardening Sistem Login, Sesi JWT & API Admin
- **Ringkasan:** Menerapkan 6 lapisan pengamanan hasil audit kode: (1) rate limiter anti brute-force (`429` + `Retry-After`) pada `/api/auth/login` dan `/api/auth/login/survey`, (2) revokasi sesi JWT instan via kolom `token_version` di tabel `users` (`002_security_hardening.sql`) yang otomatis naik saat logout/ubah password/ubah akun lain serta divalidasi langsung terhadap DB pada `/api/auth/me` & `requireAdminSession`, (3) dummy `bcrypt` constant-time check untuk mencegah timing user enumeration, (4) penghapusan `token` mentah dari JSON response body (penuh lewat `HttpOnly` cookie `sipatuh_token`), (5) pengiriman kredensial Survey via `POST` JSON body saja (tidak lewat URL query string), dan (6) HTTP Security Headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), validasi `Origin` anti-CSRF, serta batas `LIMIT 200` pada list admin.
- **File Terkait:**
  - `backend/database/001_auth_schema.sql`, `backend/database/002_security_hardening.sql`
  - `backend/src/lib/` (`rate-limit.ts`, `jwt.ts`, `auth-guard.ts`), `backend/src/repositories/` (`auth.repository.ts`, `admin-users.repository.ts`, `admin-groups.repository.ts`)
  - `backend/src/services/` (`auth.service.ts`, `survey-auth.service.ts`), `backend/src/app/api/auth/` (`login/route.ts`, `login/survey/route.ts`, `logout/route.ts`), `backend/src/app/api/admin/users/[id]/route.ts`
  - `frontend/src/services/auth.service.ts`, `frontend/next.config.ts`, `backend/next.config.ts`
- **Dampak DB/API/UI:** Kolom `token_version` ditambahkan di `spmi_stmik_time.users`; token lama langsung hangus saat logout/ubah password/nonaktif akun; endpoint kampus hanya dipanggil lewat `POST` JSON saat user login Survey (tidak di-hit saat pengujian lokal).
- **Verifikasi & QA:**
  - `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build`: lulus `0` error di kedua workspace.
  - Uji defensif lokal pada port sementara `3011` (tanpa menyentuh API kampus): security headers, penolakan `Origin` asing (`403`), `HttpOnly`-only tanpa token di JSON body, revokasi sesi `token_version` (`401` segera setelah logout), dan rate limit (`429` + `Retry-After` pada percobaan gagal ke-6) seluruhnya lulus.

### [2026-12-01] — Pemisahan Validasi Password Mode Survey (Tanpa Batas Minimal 6 Karakter)
- **Ringkasan:** Memisahkan skema validasi Zod v4 antara mode **Audit** (tetap minimal 6 karakter) dan mode **Survey** (`surveyLoginSchema` di frontend & `surveyLoginRequestSchema` di backend, minimal 1 karakter agar mendukung password bawaan kampus 4 karakter) serta otomatis membersihkan error validasi saat berpindah tab Audit ↔ Survey.
- **File Terkait:**
  - `frontend/src/schemas/auth.schema.ts`, `frontend/src/components/auth/LoginCard.tsx`
  - `backend/src/schemas/auth.schema.ts`, `backend/src/app/api/auth/login/survey/route.ts`
- **Dampak DB/API/UI:** Login mode Survey menerima password 4 karakter bawaan kampus; login mode Audit tetap ketat minimal 6 karakter.
- **Verifikasi & QA:** `typecheck`, `lint`, dan `build` pada kedua workspace lulus `0` error.

### [2026-12-01] — Penyesuaian Posisi Watermark Login & Penambahan Favicon Logo STMIK TIME
- **Ringkasan:** Menaikkan posisi watermark emblem STMIK TIME di panel kiri `LoginCard.tsx` (`-right-8 bottom-4 sm:bottom-6`), menyalin `frontend/img/Logo.png` ke `frontend/src/app/icon.png` sebagai favicon Next.js 16, dan mengecualikan `/icon.png` di `frontend/src/proxy.ts`.
- **File Terkait:**
  - `frontend/src/components/auth/LoginCard.tsx`
  - `frontend/src/app/icon.png`
  - `frontend/src/proxy.ts`
- **Dampak DB/API/UI:** Watermark login lebih proporsional dan tab browser menampilkan favicon logo STMIK TIME.
- **Verifikasi & QA:** `typecheck`, `lint`, dan `build:frontend` lulus `0` error.

### [2026-12-01] — Implementasi Pilihan Mode Login Audit vs Survey & Halaman Survey SIPATUH
- **Ringkasan:** Menambahkan pilihan tab **Audit** vs **Survey** pada `LoginCard.tsx`; mode **Audit** memakai `POST /api/auth/login` lokal (MySQL `spmi_stmik_time` + JWT `groups`), sedangkan mode **Survey** memakai `POST /api/auth/login/survey` yang meneruskan autentikasi ke web service kampus `https://portal.stmik-time.ac.id/rest/api/login/` (`GET` query params dengan fallback otomatis ke `POST` JSON jika server kampus mengembalikan `405 Method Not Allowed`), lalu mengarahkan ke `/survey/dashboard` yang menampilkan nama pengguna dan tombol Logout.
- **File Terkait:**
  - `backend/src/services/survey-auth.service.ts`, `backend/src/services/auth.service.ts` (dukungan `sub: "survey:*"` pada `getSessionFromJwt`), `backend/src/app/api/auth/login/survey/route.ts`, `backend/.env.example`, `backend/.env.local`
  - `frontend/src/services/auth.service.ts`, `frontend/src/components/auth/LoginCard.tsx`, `frontend/src/proxy.ts` (aturan RBAC `/survey` untuk group `SURVEY`), `frontend/src/app/survey/dashboard/page.tsx`
- **Dampak DB/API/UI:** Login kini mendukung dua mode (`Audit` & `Survey`) tanpa error CORS; pengguna Survey mendapat cookie JWT `sipatuh_token` (`groups: ["SURVEY"]`) dan halaman `/survey/dashboard` yang menampilkan nama user serta tombol Logout.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` kedua workspace lulus `0` error; verifikasi halaman `/login` & `/survey/dashboard` beserta API `/api/auth/login/survey`.

### [2026-12-01] — Perubahan Nama Aplikasi ke SIPATUH (Sistem Informasi Penjaminan Mutu Terpadu dan Holistik)
- **Ringkasan:** Mengganti seluruh identitas aplikasi dari `SIMPATI` (*Sistem Informasi Mutu, Penjaminan, dan Audit Internal*) menjadi **`SIPATUH`** (*Sistem Informasi Penjaminan Mutu Terpadu dan Holistik*) pada seluruh UI (`LoginCard`, `PortalSidebar`, `PortalNavbar`, `PortalFooter`, `UsersManager`, `layout.tsx`), konfigurasi cookie/JWT (`sipatuh_token`, `JWT_ISSUER=sipatuh-spmi-stmik-time`, `JWT_AUDIENCE=sipatuh-web`), serta deskripsi role `ADMIN_SPMI` di `seed.mjs` dan database `spmi_stmik_time`.
- **File Terkait:**
  - `frontend/src/app/layout.tsx`, `frontend/src/components/auth/LoginCard.tsx`, `frontend/src/components/layout/` (`PortalSidebar.tsx`, `PortalNavbar.tsx`, `PortalFooter.tsx`), `frontend/src/components/admin/UsersManager.tsx`
  - `frontend/src/lib/jwt-edge.ts`, `backend/src/lib/jwt.ts`, `frontend/.env.example`, `frontend/.env.local`, `backend/.env.example`, `backend/.env.local`
  - `backend/database/001_auth_schema.sql`, `backend/database/seed.mjs`
- **Dampak DB/API/UI:** Seluruh tampilan menggunakan branding **SIPATUH**; cookie sesi berubah ke `sipatuh_token` (user cukup login ulang sekali dengan akun yang sama).
- **Verifikasi & QA:** Audit 0 sisa referensi `SIMPATI` di luar default password seed; `build`, `typecheck`, dan `lint` kedua workspace lulus `0` error.

### [2026-12-01] — Penyeragaman Tipografi Global (Menghapus Font Monospace)
- **Ringkasan:** Menghapus seluruh 5 penggunaan class `font-mono` pada komponen `GroupsManager.tsx` dan `UsersManager.tsx`, serta mengarahkan token `--font-mono` dan elemen `code, kbd, samp, pre` di `globals.css` ke font utama `Plus Jakarta Sans` (`--font-sans`).
- **File Terkait:**
  - `frontend/src/app/globals.css`
  - `frontend/src/components/admin/GroupsManager.tsx`
  - `frontend/src/components/admin/UsersManager.tsx`
- **Dampak DB/API/UI:** Seluruh tipografi UI seragam memakai `Plus Jakarta Sans` tanpa font monospace.
- **Verifikasi & QA:** `0` kemunculan `font-mono`/`monospace` pada file TS/TSX; `typecheck`, `lint`, dan `build:frontend` lulus `0` error.

### [2026-12-01] — Implementasi Panel Admin Kontrol Akun (User Account CRUD, Ubah Password & Groups CRUD)
- **Ringkasan:** Menata sidebar Admin menjadi 2 kategori (**MENU UTAMA**: `Dashboard` dengan konten kosong bersih; **KONTROL AKUN**: `User Account` dan `Groups`) serta membangun penuh REST API terproteksi RBAC `ADMIN_SPMI` dan UI CRUD untuk `Groups` (`/admin/groups`) dan `User Account` (`/admin/users`) lengkap dengan pemilihan groups dinamis dan fitur ubah password akun.
- **File Terkait:**
  - `backend/src/lib/auth-guard.ts`, `backend/src/schemas/admin.schema.ts`, `backend/src/repositories/admin-groups.repository.ts`, `backend/src/repositories/admin-users.repository.ts`
  - `backend/src/app/api/admin/groups/` (`route.ts`, `[id]/route.ts`)
  - `backend/src/app/api/admin/users/` (`route.ts`, `[id]/route.ts`, `[id]/password/route.ts`)
  - `frontend/src/config/navigation.ts`, `frontend/src/schemas/admin.schema.ts`, `frontend/src/services/admin.service.ts`, `frontend/src/components/ui/modal.tsx`
  - `frontend/src/components/admin/` (`GroupsManager.tsx`, `UsersManager.tsx`)
  - `frontend/src/app/(portal)/admin/` (`dashboard/page.tsx`, `groups/page.tsx`, `users/page.tsx`)
- **Dampak DB/API/UI:** Admin kini dapat menambah/mengedit/menghapus `Groups` (tersimpan di tabel `roles`), menambah/mengedit/menghapus `User Account` dengan pilihan groups dinamis (`users` & `user_roles` via transaksi ACID), serta mengubah password akun (`bcryptjs`).
- **Verifikasi & QA:**
  - `npm.cmd run build`, `npm.cmd run typecheck`, `npm.cmd run lint` pada `frontend` & `backend`: lulus dengan `0` error.
  - Live E2E Admin CRUD & Security QA suite: verifikasi `401` unauthenticated, `403` non-admin (`AUDITOR`), halaman `/admin/dashboard` + `/admin/users` + `/admin/groups` (`200`), CRUD Group + duplikasi `409` + proteksi hapus group yang masih dipakai `409`, CRUD User + `password_hash` tidak bocor + login dengan group baru (`QA_DEKAN` → `/dekan/dashboard`) + ubah password (`PATCH /password`, password lama `401`, password baru `200`) + proteksi self-delete `400` seluruhnya lulus.

### [2026-12-01] — Implementasi Layout Portal Pasca-Login (Sidebar Kategori/Sub-Menu, Navbar, Konten & Footer)
- **Ringkasan:** Membangun layout portal bersama melalui Next.js Route Group `(portal)` yang mencakup `PortalSidebar` (tipe kategori menu → menu → sub-menu collapsible dengan indikator dot & status `locked`, logo `Logo.png`, status *Sistem Terhubung*), `PortalNavbar` (search filter modul/dokumen real-time, notifikasi, dropdown profil & logout), `DashboardPlaceholder`, dan `PortalFooter` untuk seluruh role (`ADMIN_SPMI`, `AUDITOR`, `AUDITEE`, `PIMPINAN`).
- **File Terkait:**
  - `frontend/src/stores/ui.store.ts`, `frontend/src/config/navigation.ts`
  - `frontend/src/components/layout/` (`PortalShell.tsx`, `PortalSidebar.tsx`, `PortalNavbar.tsx`, `PortalFooter.tsx`)
  - `frontend/src/components/dashboard/DashboardPlaceholder.tsx` (menggantikan `RoleDashboardShell.tsx`)
  - `frontend/src/app/(portal)/` (`layout.tsx`, `admin/dashboard/page.tsx`, `auditor/dashboard/page.tsx`, `auditee/dashboard/page.tsx`, `pimpinan/dashboard/page.tsx`)
- **Dampak DB/API/UI:** Seluruh halaman setelah login kini seragam dengan Sidebar kategori/sub-menu, Navbar, Area Konten Dashboard, dan Footer; URL rute tetap sama dan proteksi JWT/RBAC di `proxy.ts` tetap aktif.
- **Verifikasi & QA:**
  - `npm.cmd run build`, `npm.cmd run typecheck`, `npm.cmd run lint` pada `frontend` & `backend`: lulus dengan `0` error.
  - Verifikasi HTML SSR untuk seluruh 4 rute (`/admin/dashboard`, `/auditor/dashboard`, `/auditee/dashboard`, `/pimpinan/dashboard`): seluruh kategori menu, sub-menu, search navbar, area konten, status terhubung, dan footer ter-render dengan benar.

### [2026-12-01] — Implementasi RESTful Auth API JWT (`groups` Dinamis) & Role-Based Routing
- **Ringkasan:** Membangun sistem autentikasi RESTful mandiri berbasis JWT (`jose` HS256) dengan `groups` dinamis dari database `spmi_stmik_time` (`roles`, `users`, `user_roles`), endpoint `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, integrasi Axios + TanStack Query v5 + Zustand v5 di frontend, Next.js 16 `proxy.ts` untuk proteksi RBAC, serta 4 halaman dashboard tujuan per role.
- **File Terkait:**
  - `backend/database/001_auth_schema.sql`, `backend/database/seed.mjs`, `backend/package.json`, `backend/.env.example`, `backend/.env.local`
  - `backend/src/lib/` (`db.ts`, `jwt.ts`, `password.ts`, `api-response.ts`), `backend/src/schemas/auth.schema.ts`, `backend/src/repositories/auth.repository.ts`, `backend/src/services/auth.service.ts`
  - `backend/src/app/api/auth/` (`login/route.ts`, `me/route.ts`, `logout/route.ts`)
  - `frontend/next.config.ts`, `frontend/.env.example`, `frontend/.env.local`, `frontend/package.json`
  - `frontend/src/proxy.ts`, `frontend/src/lib/` (`jwt-edge.ts`, `axios.ts`), `frontend/src/services/auth.service.ts`, `frontend/src/stores/auth.store.ts`
  - `frontend/src/components/providers/QueryProvider.tsx`, `frontend/src/app/layout.tsx`, `frontend/src/components/auth/LoginCard.tsx`, `frontend/src/components/dashboard/RoleDashboardShell.tsx`
  - `frontend/src/app/` (`admin/dashboard/page.tsx`, `auditor/dashboard/page.tsx`, `auditee/dashboard/page.tsx`, `pimpinan/dashboard/page.tsx`)
- **Dampak DB/API/UI:** Database `spmi_stmik_time` dibuat di XAMPP dengan 4 role (`ADMIN_SPMI`, `AUDITOR`, `AUDITEE`, `PIMPINAN`) & 4 akun uji (`admin.spmi`, `auditor01`, `auditee01`, `pimpinan01`); login mengembalikan JWT + cookie `httpOnly` dan langsung mengarahkan ke `default_route` role masing-masing.
- **Verifikasi & QA:**
  - `npm.cmd run db:seed --workspace=backend`: berhasil membuat DB & seed 4 roles + 4 users.
  - `npm.cmd run build`, `npm.cmd run typecheck`, `npm.cmd run lint`: seluruhnya lulus dengan `0` error di `frontend` & `backend`.
  - E2E QA suite terhadap server live `frontend` (`3000`) + `backend` (`3001`) + MariaDB XAMPP: verifikasi `401` unauthenticated, invalid JSON, validasi Zod `400`, SQL injection `401`, login ke semua 4 role (termasuk via NIDN), isi claim JWT `groups` & `redirectTo`, cookie `HttpOnly`, proteksi RBAC antar-role di `proxy.ts`, penolakan JWT yang dimodifikasi, dan `POST /api/auth/logout` seluruhnya lulus.

### [2026-12-01] — Implementasi Tampilan Login Portal SIMPATI
- **Ringkasan:** Membangun halaman tampilan login Portal **SIMPATI (Sistem Informasi Mutu, Penjaminan, dan Audit Internal)** STMIK TIME dengan desain split-card 2 kolom, integrasi logo dari `frontend/img/Logo.png` (watermark panel kiri) & `frontend/img/STMIK TIME HORIZONTAL.png` (header panel kanan), komponen UI reusable (`Button` CVA, `Input`, `cn`), validasi form React Hook Form + Zod v4, toggle visibility password, dan feedback notifikasi Sonner.
- **File Terkait:**
  - `frontend/src/lib/utils.ts`
  - `frontend/src/app/globals.css`, `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx`, `frontend/src/app/login/page.tsx`
  - `frontend/src/components/ui/button.tsx`, `frontend/src/components/ui/input.tsx`
  - `frontend/src/schemas/auth.schema.ts`, `frontend/src/components/auth/LoginCard.tsx`
- **Dampak DB/API/UI:** UI login aktif pada rute `/` dan `/login` (validasi client-side aktif; integrasi endpoint backend `/api/auth/login` belum dibuat).
- **Verifikasi & QA:**
  - `npm.cmd run build` (`frontend` & `backend`): exited with code 0 (`/` dan `/login` ter-build statis bersih).
  - `npm.cmd run typecheck` (`tsc --noEmit` kedua workspace): exited with code 0.
  - `npm.cmd run lint` (`eslint` kedua workspace): exited with code 0.
  - Verifikasi output HTML SSR (`/` dan `/login`) & 4 kasus validasi skema Zod v4 (valid, whitespace, password pendek, panjang berlebih): seluruhnya lulus.

### [2026-12-01] — Setup Monorepo NPM Workspaces & Instalasi Seluruh Dependensi Tech Stack
- **Ringkasan:** Menginisialisasi root monorepo NPM Workspaces (`frontend/` dan `backend/`), membuat konfigurasi dasar Next.js 16 + TypeScript + Tailwind CSS v4 + ESLint 9 flat config + `.env.example`, dan menginstal seluruh dependensi sesuai tech stack proyek.
- **File Terkait:**
  - `package.json`, `.gitignore`, `package-lock.json`
  - `frontend/package.json`, `frontend/tsconfig.json`, `frontend/next.config.ts`, `frontend/postcss.config.mjs`, `frontend/eslint.config.mjs`, `frontend/src/app/globals.css`, `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx`
  - `backend/package.json`, `backend/tsconfig.json`, `backend/next.config.ts`, `backend/eslint.config.mjs`, `backend/.env.example`, `backend/src/app/api/health/route.ts`
- **Dampak DB/API/UI:** Frontend skeleton aktif di port `3000`; Backend endpoint awal `/api/health` aktif di port `3001`; template `.env.example` disiapkan untuk database `spmi_stmik_time`.
- **Verifikasi & QA:**
  - `npm.cmd install`: 400 packages added, `0 vulnerabilities`.
  - `npm.cmd run build` (`frontend` & `backend`): exited with code 0.
  - `npm.cmd run typecheck` (`tsc --noEmit` di kedua workspace): exited with code 0.
  - `npm.cmd run lint` (`eslint` di kedua workspace): exited with code 0.
  - Smoke test resolusi modul (`zod@4.6.7`, `@hookform/resolvers/zod`, `mysql2/promise`, `axios`, `clsx`, `tailwind-merge`, `class-variance-authority`): seluruhnya lulus.

### [2026-12-01] — Inisialisasi Struktur Rules, Panduan 3 Tahap, Memori, Workflow & Skill AI Agent
- **Ringkasan:** Membuat infrastruktur tata kelola AI Agent di root proyek `SPMI_STMIK_TIME` lengkap dengan aturan wajib awal chat, memori persisten, panduan 3 tahapan, workflow analisis folder, dan definisi skill Senior FE/BE/QA sesuai Tech Stack proyek.
- **File Terkait:**
  - `AGENTS.md`
  - `Agents/rules.md`
  - `Agents/agent.md`
  - `Agents/memory.md`
  - `.agent/workflow.md`
  - `.agent/skill.md`
  - `.agent/rules/mandatory-rules.md`
  - `.agent/skills/spmi-engineering-qa/SKILL.md`
- **Dampak DB/API/UI:** Belum ada perubahan pada kode aplikasi maupun database `spmi_stmik_time`.
- **Verifikasi & QA:** Verifikasi keberadaan seluruh file, konsistensi tautan antar file, format frontmatter rule `always_on`, dan kelengkapan tech stack.

---

## 5. Catatan Bug, Kendala & Solusi (Known Issues & Fixes)

- *Belum ada catatan bug atau kendala implementasi.*
