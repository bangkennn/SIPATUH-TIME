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

### [2026-12-11] — Pengaturan Target Role Penerima di Tingkat Publikasi Survey (`survey_form_roles`)
- **Ringkasan:** Menambahkan pengaturan **Target Role Penerima Survey** secara eksplisit pada menu **Publikasi Survey** (`/survey/admin/surveys`) agar Admin dapat menentukan setiap Survey dilempar ke role kampus mana saja: (1) Migrasi non-destruktif `011_survey_form_roles.sql` menambahkan tabel relasi `survey_form_roles (survey_id, role_code)` (FK `ON DELETE CASCADE`) beserta backfill otomatis untuk survey existing, (2) Validasi Zod v4 (`targetRoles` min 1 role) & penyimpanan transaksi ACID di `survey-admin.repository.ts` + guard publikasi `400` bila `targetRoles` kosong di `surveys/[id]/publish/route.ts`, (3) `survey-respondent.repository.ts` menyaring ketat `listPublishedSurveysForRespondent` melalui `INNER JOIN survey_form_roles` serta menolak percobaan submit langsung dari role di luar target survey dengan `403 Forbidden`, dan (4) `SurveyFormsManager.tsx` dilengkapi panel multi-pilih **Target Role Penerima Survey** (+ *Pilih Semua* / *Reset*) berbasis `/api/survey/admin/roles`, kolom badge **Target Role** pada tabel, serta dropdown **Filter Target Role** di toolbar.
- **File Terkait:**
  - `backend/database/011_survey_form_roles.sql`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`), `backend/src/app/api/survey/admin/surveys/[id]/publish/route.ts`
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`, `frontend/src/components/survey/SurveyFormsManager.tsx`
- **Dampak DB/API/UI:** 1 Master Section reusable dapat dipakai pada beberapa Survey berbeda tanpa bocor ke role lain; responden hanya melihat dan dapat mengirim jawaban untuk Survey yang menargetkan role-nya.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML`; migrasi `011_survey_form_roles.sql` diterapkan ke `spmi_stmik_time`; suite E2E QA lokal (10/10 assertion lulus tanpa menyentuh API kampus: penolakan `targetRoles: []` `400`, visibilitas eksklusif `mahasiswa` & tersembunyi untuk `dosen` meski soal bersama, pemblokiran direct submit `dosen` `403 Forbidden`, serta visibilitas langsung setelah `dosen` ditambahkan) seluruhnya lulus dan data uji dibersihkan.

### [2026-12-10] — Filter Pengecualian Nama Dosen Placeholder (`DOSEN`) pada Section EDOM Berulang per KRS
- **Ringkasan:** Menambahkan helper `isPlaceholderDosenName()` pada `campus-academic.service.ts` dan menerapkannya pada `getStudentKrsSchedulesForSkema()` agar mata kuliah KRS yang nama dosennya masih placeholder (`DOSEN` / `dosen` / kosong / `-`) atau `idDosen <= 0` otomatis dilewati dari pengulangan penilaian EDOM maupun validasi submit responden.
- **File Terkait:**
  - `backend/src/services/campus-academic.service.ts`
- **Dampak DB/API/UI:** Bila mahasiswa memiliki misalnya 4 dosen bernama asli dan 1 dosen bernama `DOSEN`, portal mahasiswa otomatis hanya menampilkan dan mewajibkan penilaian pada 4 dosen bernama asli (`Mata Kuliah 1/4` s.d. `4/4`).
- **Verifikasi & QA:** `npm.cmd run build --workspace=backend`, `npm.cmd run typecheck`, dan `npm.cmd run lint` lulus `0` errors dan `0` warnings; uji unit filter memastikan `DOSEN`, `dosen`, `-`, dan string kosong tersaring keluar sementara nama dosen asli tetap tampil.

### [2026-12-10] — Konfigurasi Akses Jaringan LAN (`http://192.168.3.144:3000`) & Multi-Origin Anti-CSRF
- **Ringkasan:** Mengaktifkan akses portal SIPATUH dari komputer lain dalam jaringan LAN melalui `http://192.168.3.144:3000` tanpa membuka port backend (`3001`) maupun MySQL (`3306`) ke luar: (1) Menambahkan `-H 0.0.0.0` pada script `dev` & `start` di `frontend/package.json`, (2) Menambahkan `allowedDevOrigins` berbasis env `ALLOWED_DEV_ORIGINS` (default mencakup `192.168.3.144,localhost,127.0.0.1`) di `frontend/next.config.ts` beserta `frontend/.env.local` & `frontend/.env.example`, (3) Memperbarui `validateMutationOrigin` (`backend/src/lib/auth-guard.ts`) & `getCorsHeaders` (`backend/src/lib/api-response.ts`) agar mendukung daftar `FRONTEND_ORIGIN` dipisah koma (`http://localhost:3000,http://192.168.3.144:3000`) pada `backend/.env.local` & `backend/.env.example`.
- **File Terkait:**
  - `frontend/package.json`, `frontend/next.config.ts`, `frontend/.env.local`, `frontend/.env.example`
  - `backend/src/lib/auth-guard.ts`, `backend/src/lib/api-response.ts`, `backend/.env.local`, `backend/.env.example`
- **Dampak DB/API/UI:** Komputer lain di LAN dapat mengakses penuh `http://192.168.3.144:3000` (login Audit/Survey, isi EDOM, admin CRUD) melalui proxy `/api/*`, sementara origin asing di luar daftar tetap ditolak `403 Forbidden`.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; pengujian live ke `http://192.168.3.144:3000` memverifikasi `/login` (`200`), `/api/health` (`200`), `Origin: https://evil.example` (`403`), dan `Origin: http://192.168.3.144:3000` (lolos origin guard → `401` unauthenticated); aturan inbound Windows Firewall TCP `3000` sudah aktif.

### [2026-12-10] — Penyeragaman Batas 5.000 Karakter pada Seluruh Field Teks Panjang Modul Survey (`TEXT`)
- **Ringkasan:** Menyeragamkan seluruh field keterangan, petunjuk, teks pertanyaan, dan jawaban uraian modul Survey ke batas maksimal **5.000 karakter** dengan umpan balik validasi lengkap: (1) Migrasi non-destruktif `010_survey_long_text_limits.sql` mengubah `survey_categories.description` dan `survey_questions.helper_text` dari `VARCHAR(255)` menjadi `TEXT NULL`, (2) Memperbarui Zod v4 backend & frontend menjadi `.max(5000)` untuk `Keterangan Section`, `Teks Pertanyaan`, `Keterangan/Petunjuk Pertanyaan`, dan `Jawaban Teks/Paragraf Responden` (sejajar dengan `Deskripsi Survey`), (3) Menambahkan penghitung karakter (`x / 5.000 karakter`), pesan error merah di bawah field, textarea 4 baris (Section) & 2 baris (Petunjuk Pertanyaan), serta callback toast `onInvalid` pada modal Section & Pertanyaan di `SurveyQuestionsManager.tsx`, dan (4) Menambahkan `whitespace-pre-line` pada `currentSection.description` & `q.helperText` di `SurveyRespondentPortal.tsx`.
- **File Terkait:**
  - `backend/database/010_survey_long_text_limits.sql`, `backend/src/schemas/survey.schema.ts`
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyRespondentPortal.tsx`)
- **Dampak DB/API/UI:** Seluruh field teks panjang Survey mendukung hingga 5.000 karakter secara konsisten, menampilkan penghitung & umpan balik error jelas saat validasi gagal, dan mempertahankan format baris baru di sisi responden.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML`; migrasi `010_survey_long_text_limits.sql` diterapkan ke `spmi_stmik_time`; QA lokal memverifikasi penolakan `> 5.000` karakter (`400`) serta penyimpanan utuh `Keterangan Section` (`798` karakter), `Pertanyaan` (`2.499` karakter), dan `Petunjuk Pertanyaan` (`748` karakter) (`201`), lalu seluruh data uji dibersihkan.

### [2026-12-10] — Perluasan Kapasitas Deskripsi Survey (`TEXT`, Maks 5.000 Karakter) & Umpan Balik Validasi Form
- **Ringkasan:** Memperbaiki kendala tombol **Simpan Survey** yang tampak diam saat deskripsi surat pengantar melebihi 500 karakter: (1) Migrasi non-destruktif `009_survey_description_text.sql` mengubah `survey_forms.description` dari `VARCHAR(500)` menjadi `TEXT NULL`, (2) Menaikkan batas Zod v4 `description` di backend & frontend menjadi `5.000` karakter, (3) Menampilkan pesan error langsung di bawah field (`description`, `periodLabel`, `semester`), indikator jumlah karakter (`x / 5.000 karakter`), serta callback `onInvalid` toast pada `SurveyFormsManager.tsx`, dan (4) Menambahkan `whitespace-pre-line` pada header pengisian survey di `SurveyRespondentPortal.tsx` agar surat pengantar multi-paragraf tampil rapi sesuai baris aslinya.
- **File Terkait:**
  - `backend/database/009_survey_description_text.sql`, `backend/src/schemas/survey.schema.ts`
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/components/survey/` (`SurveyFormsManager.tsx`, `SurveyRespondentPortal.tsx`)
- **Dampak DB/API/UI:** Surat pengantar resmi hingga 5.000 karakter tersimpan utuh beserta jeda barisnya, dan setiap error validasi form kini langsung tampil lewat pesan merah & toast.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML`; migrasi `009_survey_description_text.sql` diterapkan ke `spmi_stmik_time`; QA lokal memverifikasi penolakan `> 5.000` karakter (`400`) dan penyimpanan utuh surat pengantar multi-baris `750` karakter (`201`), lalu data uji dibersihkan.

### [2026-12-10] — Penambahan Dropdown Semester (`Ganjil` / `Genap`) pada Form Publikasi Survey
- **Ringkasan:** Menambahkan kolom `semester` (`Ganjil` / `Genap`) pada `survey_forms` (migrasi non-destruktif `008_survey_semester.sql`), validasi Zod v4 di backend & frontend (`SURVEY_SEMESTERS`), dropdown **`Semester`** tepat di sebelah kanan input `Periode (Opsional)` pada modal **Buat / Edit Survey untuk Publikasi** (`SurveyFormsManager.tsx`), serta menampilkan label gabungan `Periode · Semester` secara konsisten di tabel Publikasi Survey, Hasil Responden (`SurveyResponsesManager.tsx`), dan Daftar Survey responden (`SurveyRespondentPortal.tsx`).
- **File Terkait:**
  - `backend/database/008_survey_semester.sql`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`
  - `frontend/src/components/survey/` (`SurveyFormsManager.tsx`, `SurveyResponsesManager.tsx`, `SurveyRespondentPortal.tsx`)
- **Dampak DB/API/UI:** Setiap survey kini memiliki field `semester` terstruktur (`Ganjil` | `Genap` | `null`) dengan dropdown di sebelah kanan `Periode` pada modal Buat/Edit Survey dan ikut ditampilkan serta dapat dicari di tabel Admin & Responden.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML`; migrasi `008_survey_semester.sql` diterapkan ke `spmi_stmik_time`; QA lokal memverifikasi penolakan nilai tidak valid (`400`), create `Ganjil` (`201`), update `Genap` (`200`), dan reset kosong ke `null` (`200`) lalu data uji dibersihkan.

### [2026-12-10] — Implementasi Section EDOM Berulang Otomatis per Mata Kuliah & Dosen KRS + ID Soal + Export Excel Flat
- **Ringkasan:** Membangun fitur **Section berulang otomatis per Mata Kuliah & Dosen KRS (`is_krs_loop`)** untuk mahasiswa di dalam 1 alur Survey terpadu, lengkap dengan identitas **`ID Soal`**, rekap skor rata-rata per dosen, dan export Excel flat: (1) Migrasi SQL `007_survey_krs_loop.sql` menambahkan `survey_categories.is_krs_loop`, `survey_forms.campus_skema_krs_id` & `campus_skema_krs_label`, serta kolom konteks KRS (`target_skedul_id`, `target_dosen_id`, `target_dosen_name`, `target_matakuliah_id`, `target_matakuliah_name`, `target_kelas`) dengan unique key `(response_id, question_id, target_skedul_id)`, (2) Service baru `campus-academic.service.ts` mengintegrasikan API portal kampus (`/tahunajaran`, `/skemakrs`, `/skedul/idskemakrs/{id}`, `/matakuliah`, `/dosen` ter-sanitasi ketat hanya `id` & `namaDosen`, dan `/krs/nim/{nim}`) dengan cache TTL 5 menit + mock lokal khusus dev `dev.mahasiswa`, serta endpoint `GET /api/survey/admin/skema-krs` (`SURVEY_ADMIN`), (3) Bank Pertanyaan menampilkan kolom **`ID Soal` (`#id`)** dan toggle **`Berulang per Mata Kuliah / Dosen KRS (EDOM)`** pada Master Section; Publikasi Survey otomatis meminta pilihan **Skema KRS / Tahun Ajaran** bila memuat section KRS-loop dan memblokir publikasi (`400`) jika belum dipilih, (4) Portal Responden Mahasiswa otomatis menjabarkan Section EDOM menjadi 1 halaman per Mata Kuliah & Dosen KRS secara berurutan (`Dosen 1 → Berikutnya → Dosen 2 → ... → Section selanjutnya → Kirim`) dengan isolasi state & conditional logic per `${questionId}:${skedulId}`, dan (5) Hasil Responden & Export Excel (`survey-excel.ts`) dilengkapi **Filter Dosen (EDOM)**, **Rekap Skor Rata-Rata EDOM per Dosen** (grafik + tabel + sheet Excel), serta sheet **`Detail Jawaban (Flat)`** memuat `ID Record`, `ID Soal`, `ID Dosen`, `Nama Dosen`, `ID MK`, `Mata Kuliah`, `Kelas`, `Nilai`, dan `Jawaban`.
- **File Terkait:**
  - `backend/database/007_survey_krs_loop.sql`
  - `backend/src/services/campus-academic.service.ts`, `backend/src/app/api/survey/admin/skema-krs/route.ts`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `backend/src/app/api/survey/admin/` (`responses/route.ts`, `surveys/[id]/publish/route.ts`), `backend/src/app/api/survey/my-surveys/` (`route.ts`, `[surveyId]/submit/route.ts`)
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`, `frontend/src/lib/survey-excel.ts`
  - `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyFormsManager.tsx`, `SurveyResponsesManager.tsx`, `SurveyRespondentPortal.tsx`)
- **Dampak DB/API/UI:** Admin cukup membuat soal EDOM umum 1 kali (dengan `ID Soal` jelas) pada Master Section ber-flag `is_krs_loop`; mahasiswa otomatis menilai semua mata kuliah & dosen aktif sesuai KRS-nya dalam 1 kali pengisian survey; Admin memperoleh rekap per dosen dan Excel flat siap olah.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis memastikan `0` `font-mono`/`monospace`/`dangerouslySetInnerHTML`/`innerHTML` dan data pribadi dosen (`email`/`noTelepon`/`alamat`) tidak pernah dibaca atau dikembalikan; migrasi `007_survey_krs_loop.sql` sukses diterapkan ke `spmi_stmik_time` (`is_krs_loop`, `campus_skema_krs_id/label`, kolom `target_*`, serta indeks unik `uq_survey_answer_resp_q_skedul`); suite E2E QA lokal (34/34 assertion lulus tanpa menyentuh API kampus: RBAC `/skema-krs` `401`/`403`/`200`, guard publikasi tanpa Skema KRS `400`, publikasi dengan Skema KRS `200`, ekspansi otomatis 1 section normal + 3 halaman KRS `dev.mahasiswa`, validasi dosen kurang `400`, isolasi conditional logic per `skedulId` + pembuangan jawaban spoofed tersembunyi `201`, anti-double-submit `409`, rekap `dosenSummary`, `flatAnswers` memuat `ID Soal` + `ID Dosen` + MK + Kelas + Nilai, serta filter `?dosenId=35`) seluruhnya lulus dan seluruh data uji QA telah dibersihkan.

### [2026-12-09] — Penyederhanaan Header Pengisian Survey Responden (Hapus Progress Bar, Pill Section & Label Bagian X dari Y)
- **Ringkasan:** Menghapus progress bar, deretan pill section, dan label/badge `Bagian X dari Y` pada halaman pengisian survey responden (`SurveyRespondentPortal.tsx`) agar tampilan pengisian lebih bersih dan langsung fokus pada judul survey, nama section aktif, dan daftar pertanyaan.
- **File Terkait:**
  - `frontend/src/components/survey/SurveyRespondentPortal.tsx`
- **Dampak DB/API/UI:** Murni penyederhanaan UI pengisian survey responden; alur multi-section & logika bersyarat tetap berjalan penuh.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build` pada `@spmi/frontend` lulus `0` errors dan `0` warnings.

### [2026-12-09] — Fix Bug Premature Form Submit Saat Klik Tombol `Berikutnya` di Survey Wizard
- **Ringkasan:** Memperbaiki bug React DOM button-recycling pada `SurveyRespondentPortal.tsx` di mana mengklik tombol `Berikutnya` menuju Section terakhir mengganti atribut `type="button"` menjadi `type="submit"` pada node DOM yang sama sehingga memicu `onSubmit` & toast validasi Section berikutnya secara prematur. Kini `<form onSubmit={(e) => e.preventDefault()}>`, tombol `Berikutnya` (`key="btn-next-section"`) memanggil `e.preventDefault()`, dan tombol `Kirim Jawaban Survey` (`key="btn-submit-survey"`, `type="button"`) mengeksekusi `handleSubmitForm` secara eksplisit.
- **File Terkait:**
  - `frontend/src/components/survey/SurveyRespondentPortal.tsx`
- **Dampak DB/API/UI:** Perpindahan antar-Section berlangsung bersih tanpa toast error prematur.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build` pada `@spmi/frontend` lulus `0` errors dan `0` warnings.

### [2026-12-09] — Implementasi Sistem Logika Bersyarat (Conditional Logic / Pertanyaan Lanjutan)
- **Ringkasan:** Menambahkan fitur percabangan pertanyaan bersyarat (*Conditional Logic*) end-to-end pada Bank Pertanyaan & pengisian Survey responden: (1) Migrasi non-destruktif `006_survey_question_conditions.sql` menambahkan kolom `parent_question_id` (FK `ON DELETE SET NULL`) dan `trigger_answer_value` pada `survey_questions`, (2) Backend memvalidasi relasi anti-circular (`SurveyQuestionValidationError` `400`) serta mengevaluasi ulang visibilitas kondisi saat submit responden sehingga pertanyaan lanjutan yang tersembunyi (mis. jawaban `"Tidak"`) tidak memblokir validasi `Wajib Diisi` dan tidak menyimpan jawaban tersembunyi/spoofed, sementara bila syarat terpenuhi (mis. `"Ya"`) tetap divalidasi ketat, (3) Modal Question Builder Admin (`SurveyQuestionsManager.tsx`) dilengkapi panel **Logika Bersyarat / Pertanyaan Lanjutan** dengan dropdown otomatis opsi jawaban pemicu & indikator syarat pada tabel Bank Pertanyaan, dan (4) `SurveyRespondentPortal.tsx` menampilkan/menyembunyikan pertanyaan lanjutan secara real-time dengan penomoran dinamis dan pembersihan jawaban pertanyaan tersembunyi sebelum submit.
- **File Terkait:**
  - `backend/database/006_survey_question_conditions.sql`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `backend/src/app/api/survey/admin/questions/` (`route.ts`, `[id]/route.ts`)
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`
  - `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyRespondentPortal.tsx`)
- **Dampak DB/API/UI:** 1 pertanyaan pemicu (mis. *"Apakah pernah menggunakan layanan publik?"* → `Ya` / `Tidak`) dapat memicu satu atau banyak pertanyaan lanjutan secara real-time di responden tanpa memaksa responden yang menjawab `Tidak`.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; E2E QA lokal (guard siklus melingkar `400`, submit `"Tidak"` melewati pertanyaan lanjutan wajib & membuang spoofed answer `201` dengan `1` jawaban tersimpan, submit `"Ya"` tanpa lanjutan ditolak `400`, submit `"Ya"` + lanjutan tersimpan `201` dengan `2` jawaban) seluruhnya lulus tanpa menyentuh API kampus.

### [2026-12-09] — Penyeragaman Layout Portal SIPATUH (Sidebar & Navbar) untuk Seluruh Role Survey Responden
- **Ringkasan:** Memindahkan rute responden Survey `/survey/[role]/*` ke dalam Route Group `(portal)` sehingga seluruh role non-admin (`dosen`, `mahasiswa`, `prodi`, `keuangan`, `marketing`, dll.) memakai **Sidebar, Navbar, dan Footer Portal SIPATUH** yang identik dengan Admin: (1) Sidebar responden memiliki 2 kategori bersih: **`MENU UTAMA`** (`Dashboard` → `/survey/[role]/dashboard`, tampilan awal bersih persis seperti Admin) dan **`SURVEY`** (`Daftar Survey` → `/survey/[role]/surveys`, tabel survey aktif, Multi-Step Section Wizard ala Google Form, kunci 1x jawab, serta Record & Jawaban Saya per Section), (2) `PortalNavbar` ikut membersihkan cache query `["survey"]` saat logout.
- **File Terkait:**
  - `frontend/src/config/navigation.ts`, `frontend/src/components/layout/PortalSidebar.tsx`, `frontend/src/components/layout/PortalNavbar.tsx`
  - `frontend/src/components/survey/SurveyRespondentPortal.tsx`
  - `frontend/src/app/(portal)/survey/[role]/dashboard/page.tsx`, `frontend/src/app/(portal)/survey/[role]/surveys/page.tsx`
- **Dampak DB/API/UI:** Seluruh role responden kini memiliki tampilan konsisten dengan Portal Admin SIPATUH; proteksi lintas-role di `proxy.ts` mencakup `/survey/[role]/dashboard` maupun `/survey/[role]/surveys`.
- **Verifikasi & QA:** `npm.cmd run build --workspace=frontend`, `npm.cmd run typecheck`, dan `npm.cmd run lint` lulus `0` errors dan `0` warnings; E2E QA lokal memverifikasi SSR Sidebar (`Menu Utama`, `Daftar Survey`, `/survey/dosen/surveys`), halaman `/survey/dosen/dashboard` (`200`) & `/survey/dosen/surveys` (`200`), serta pemblokiran lintas-role `mahasiswa` → `/survey/dosen/surveys` (`307`).

### [2026-12-09] — Penyederhanaan Kolom Tabel Publikasi Survey (Hapus Kolom Badge Section Terpilih)
- **Ringkasan:** Menghapus kolom `Section Terpilih (Urutan)` dari tabel `Publikasi Survey` (`SurveyFormsManager.tsx`) agar baris tabel tetap ringkas dan tidak padat ketika banyak section dipilih; detail & urutan section tetap dapat dilihat dan diubah melalui modal Edit Survey.
- **File Terkait:**
  - `frontend/src/components/survey/SurveyFormsManager.tsx`
- **Dampak DB/API/UI:** Tabel `Publikasi Survey` kini terdiri dari 6 kolom bersih (`No | Judul Survey | Pertanyaan | Responden | Status | Aksi`).
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build` pada `@spmi/frontend` lulus `0` errors dan `0` warnings.

### [2026-12-09] — Alur 2-Langkah Hasil Responden (Pilih Survey dengan Filter Tahun & Search → Analitik Detail)
- **Ringkasan:** Memperbarui halaman `/survey/admin/responses` (`SurveyResponsesManager.tsx`) menjadi alur 2 langkah bergaya Tabulasi Filament: (1) **Tampilan Pilih Survey** dengan filter **Status** (`Semua`, `Dipublikasikan`, `Draft`), **Filter Tahun** (otomatis mengekstrak tahun dari periode & tanggal pembuatan survey), dan **Search** judul/periode/section sebelum masuk ke hasil, serta (2) **Tampilan Detail Hasil Survey Terpilih** (breadcrumb interaktif + tombol `Pilih Survey Lain`, KPI fokus survey terpilih, Multi-Chart per Role & per Pertanyaan, tabel Record Responden + modal detail per Section, serta Export Excel + Chart khusus survey terpilih).
- **File Terkait:**
  - `frontend/src/components/survey/SurveyResponsesManager.tsx`
- **Dampak DB/API/UI:** Query `/api/survey/admin/responses?surveyId=...` hanya dipanggil setelah Admin memilih survey target sehingga hasil grafik, record, dan export Excel fokus 100% pada 1 survey.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build --workspace=frontend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`monospace`/`dangerouslySetInnerHTML`.

### [2026-12-09] — Penambahan Akun Simulasi Uji Lokal Role Survey (Khusus Development Opt-In)
- **Ringkasan:** Menambahkan dukungan akun uji lokal (`dev.dosen`, `dev.mahasiswa`, `dev.prodi`, `dev.keuangan`, `dev.marketing`, password `dev123`) pada `survey-auth.service.ts` dengan **kunci ganda** (`NODE_ENV !== "production"` DAN `ENABLE_SURVEY_DEV_ACCOUNTS=true` di `backend/.env.local`; default `false` di `.env.example`) agar pengujian lokal tiap role (`/survey/dosen/dashboard`, dst.) tidak menyentuh akun asli maupun memanggil endpoint portal kampus. Login akun asli kampus tetap berjalan normal tanpa perubahan.
- **File Terkait:**
  - `backend/src/services/survey-auth.service.ts`
  - `backend/.env.local`, `backend/.env.example`
- **Dampak DB/API/UI:** Tidak mengubah database, UI login, maupun perilaku endpoint kampus; di `production` fitur ini nonaktif otomatis.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build --workspace=backend` lulus `0` errors dan `0` warnings.

### [2026-12-09] — Integrasi Role Kampus (`/rest/api/roles`) & Routing Login Dinamis `/survey/[role]/dashboard`
- **Ringkasan:** Mengintegrasikan daftar role resmi portal kampus (`GET https://portal.stmik-time.ac.id/rest/api/roles`: `administrator`, `mahasiswa`, `keuangan`, `prodi`, `marketing`, `dosen`) ke sistem Survey SIPATUH serta menerapkan routing login dinamis per role responden: (1) saat login Survey, `campusToken` disimpan aman di cookie `HttpOnly` terpisah (`sipatuh_campus_token`, tidak pernah terekspos ke JSON/JS dan otomatis dihapus saat logout), (2) endpoint proxy backend baru `GET /api/survey/admin/roles` (terproteksi `SURVEY_ADMIN`, cache memori 5 menit + fallback 6 role kampus) memasok Target Role dinamis untuk `SurveyQuestionsManager` dan filter role pada `SurveyResponsesManager`, (3) `survey-auth.service.ts` mengarahkan non-admin otomatis ke `/survey/[role]/dashboard` (mis. `mahasiswa` → `/survey/mahasiswa/dashboard`, `dosen` → `/survey/dosen/dashboard`, `prodi` → `/survey/prodi/dashboard`, dst.), (4) `frontend/src/proxy.ts` memblokir akses lintas-role antar `/survey/[role]/*`, dan (5) halaman dinamis `frontend/src/app/survey/[role]/dashboard/page.tsx` merender `SurveyRespondentPortal` dengan identitas role kontekstual.
- **File Terkait:**
  - `backend/src/lib/jwt.ts` (`CAMPUS_TOKEN_COOKIE_NAME`), `backend/src/services/survey-auth.service.ts`, `backend/src/app/api/auth/login/survey/route.ts`, `backend/src/app/api/auth/logout/route.ts`, `backend/src/app/api/survey/admin/roles/route.ts`
  - `frontend/src/proxy.ts`, `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`
  - `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyResponsesManager.tsx`, `SurveyRespondentPortal.tsx`)
  - `frontend/src/app/survey/[role]/dashboard/page.tsx`, `frontend/src/app/survey/dashboard/page.tsx`
- **Dampak DB/API/UI:** Target Role pada Bank Pertanyaan & Hasil Responden sinkron dengan `/rest/api/roles` portal kampus; login Survey responden otomatis masuk ke `/survey/[role]/dashboard` masing-masing dengan proteksi lintas-role di Edge Proxy.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML` & `campusToken` khusus cookie `HttpOnly`; E2E QA lokal (`/api/survey/admin/roles` `403`/`200` + 6 role kampus, `/survey/mahasiswa/dashboard` `200`, pemblokiran lintas role `mahasiswa` → `dosen` `307` & `dosen` → `mahasiswa` `307`, redirect legacy `/survey/dashboard` `307`, serta RBAC `/survey/admin/surveys` `200`/`307`) seluruhnya lulus tanpa menyentuh API kampus.

### [2026-12-09] — Pemisahan Menu Bank Pertanyaan vs Publikasi Survey & Master Section Reusable (Pivot `survey_form_sections`)
- **Ringkasan:** Memisahkan alur manajemen survey menjadi dua menu terpisah di bawah kategori sidebar `FORM CONTROL` (keduanya bergaya Tabulasi CRUD Filament): (1) **`Bank Pertanyaan` (`/survey/admin/questions`)** murni mengelola **Bank Pertanyaan** (pertanyaan + target role + section) dan **Master Section / Kategori** independen, serta (2) **`Publikasi Survey` (`/survey/admin/surveys`)** untuk membuat/mengedit Survey dengan **pemilih & pengurut Section (`↑/↓`)** dari Master Section serta kontrol **Publikasikan / Draft**. Migrasi `005_survey_form_sections_pivot.sql` memisahkan `survey_categories` menjadi Master Section independen dan menghubungkannya ke `survey_forms` via tabel pivot many-to-many `survey_form_sections` (`survey_id`, `category_id`, `sort_order`) sehingga 1 Section + seluruh pertanyaannya dapat dipakai ulang lintas Survey.
- **File Terkait:**
  - `backend/database/005_survey_form_sections_pivot.sql`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `backend/src/app/api/survey/admin/` (`surveys/route.ts`, `surveys/[id]/route.ts`, `surveys/[id]/publish/route.ts`, `categories/route.ts`, `categories/[id]/route.ts`)
  - `frontend/src/config/navigation.ts`, `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`
  - `frontend/src/components/survey/` (`SurveyFormsManager.tsx`, `SurveyQuestionsManager.tsx`), `frontend/src/app/(portal)/survey/admin/surveys/page.tsx`
- **Dampak DB/API/UI:** Master Section kini independen dan reusable di banyak Survey; Admin tinggal mencentang & mengurutkan Section saat membuat/edit Survey di menu `Publikasi Survey`; responden & analitik otomatis mengikuti urutan `survey_form_sections.sort_order`.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`dangerouslySetInnerHTML`; E2E QA suite lokal (Master Section independen, reuse 1 Section lintas 2 Survey, guard hapus Section terpakai `409`, guard publikasi kosong `400`, pengiriman Section berurutan ke responden, submit `201`, anti-double-submit `409`, serta analitik & detail Admin) seluruhnya lulus tanpa menyentuh API kampus.

### [2026-12-08] — Redesign UI Bank Pertanyaan Survey menjadi Tabulasi CRUD ala Filament
- **Ringkasan:** Mengubah tata letak halaman `/survey/admin/questions` (`SurveyQuestionsManager.tsx`) dari 3 blok berbasis card bertumpuk menjadi **1 Resource Table Container bergaya Laravel Filament** dengan header breadcrumb + 1 tombol aksi primer dinamis dan 3 tabulasi CRUD bersih (`Daftar Survey`, `Section / Kategori`, dan `Bank Pertanyaan`) lengkap dengan toolbar filter/search, badge status dot, tombol navigasi cepat antar-tab (`Kelola`, klik jumlah Section/Pertanyaan), serta footer ringkas tabel.
- **File Terkait:**
  - `frontend/src/components/survey/SurveyQuestionsManager.tsx`
- **Dampak DB/API/UI:** Murni perubahan tampilan frontend (zero perubahan API/DB); seluruh operasi CRUD Survey, Section, Pertanyaan, Duplikat, dan Publikasi/Draft tetap berjalan penuh dalam format tabel bersih tanpa card.
- **Verifikasi & QA:** `npm.cmd run typecheck`, `npm.cmd run lint`, dan `npm.cmd run build --workspace=frontend` lulus `0` errors dan `0` warnings; audit statis `0` `font-mono`/`monospace`/`dangerouslySetInnerHTML`.

### [2026-12-08] — Refactor Hierarki Survey menjadi 1 Survey → Multi-Section / Kategori (Ala Google Form Stepper)
- **Ringkasan:** Mengubah arsitektur publikasi dan pengisian survey dari publikasi per kategori menjadi hierarki **1 Survey (`survey_forms`) → beberapa Section/Kategori (`survey_categories`) → Pertanyaan (`survey_questions`) + Target Role (`survey_question_roles`)** persis seperti alur Section pada Google Form: (1) Migrasi DB `004_survey_forms_sections.sql` menambahkan tabel `survey_forms`, FK `survey_categories.survey_id`, serta memindahkan unik responden pada `survey_responses` menjadi `UNIQUE KEY uq_survey_response_form_user (survey_id, respondent_username)` sambil menjaga seluruh data existing aman, (2) REST API baru `/api/survey/admin/surveys` (CRUD + `PATCH /[id]/publish`) dan `/api/survey/my-surveys/[surveyId]/submit`, menghapus rute lama `/categories/[id]/publish` dan `/my-surveys/[categoryId]/submit`, (3) Panel Admin `SurveyQuestionsManager.tsx` ditata menjadi 3 bagian (Daftar Survey & kontrol Publikasi/Draft, strip Section/Kategori per Survey aktif, dan Bank Pertanyaan Google Form Builder), (4) Halaman Responden `/survey/dashboard` menampilkan Multi-Step Section Wizard (`Bagian X dari Y`, progress bar, validasi wajib per section, tombol `Sebelumnya` / `Berikutnya →` / `Kirim Jawaban Survey`) serta tampilan read-only **Record & Jawaban Saya** yang dikelompokkan per Section, dan (5) Hasil Responden (`SurveyResponsesManager.tsx`) & Export Excel (`survey-excel.ts`) mendukung filter per Survey, Section, Role, Multi-Chart, Detail per Section, serta grafik Excel (`Responden per Survey`).
- **File Terkait:**
  - `backend/database/004_survey_forms_sections.sql`
  - `backend/src/schemas/survey.schema.ts`, `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `backend/src/app/api/survey/admin/surveys/` (`route.ts`, `[id]/route.ts`, `[id]/publish/route.ts`), `backend/src/app/api/survey/my-surveys/[surveyId]/submit/route.ts`
  - `backend/src/app/api/survey/admin/` (`categories/route.ts`, `categories/[id]/route.ts`, `questions/route.ts`, `responses/route.ts`)
  - `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`, `frontend/src/lib/survey-excel.ts`
  - `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyResponsesManager.tsx`), `frontend/src/app/survey/dashboard/page.tsx`
- **Dampak DB/API/UI:** Publikasi kini dilakukan per 1 Survey induk; responden hanya melihat Section yang memuat pertanyaan untuk role-nya, mengisi berurutan dari Section 1 → Section 2 → dst., dan terkunci setelah 1 kali submit per Survey.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, dan `npm.cmd run lint` pada `@spmi/frontend` & `@spmi/backend` seluruhnya lulus `0` errors dan `0` warnings; audit statis memastikan `0` `font-mono`/`dangerouslySetInnerHTML` dan 100% SQL parameterized; E2E QA suite lokal (RBAC `403`, Draft tersembunyi, guard publikasi kosong `400`, alur Survey → 2 Section berurutan → Submit lintas section `201`, anti-double-submit `409`, tampilan jawaban tersimpan berlabel Section, serta Analitik & Detail Admin) seluruhnya lulus tanpa menyentuh API kampus dan data existing DB tetap utuh.

### [2026-12-08] — Implementasi Penuh Sistem Survey (Form Control Bank Pertanyaan, Publikasi, Responden Role A, Multi-Chart & Export Excel)
- **Ringkasan:** Membangun sistem survey end-to-end untuk **Survey Admin (`/survey/admin/...`)** dan **Responden Role A (`/survey/dashboard`)**: (1) Database 6 tabel (`003_survey_system.sql`) dengan `UNIQUE KEY (category_id, respondent_username)` anti-submit ulang, (2) Sidebar `SURVEY_ADMIN` dengan kategori `FORM CONTROL` (`Bank Pertanyaan`) dan `HASIL & LAPORAN` (`Hasil Responden`), (3) Google Form-style Question Builder (Skala Likert, Pilihan Ganda, Kotak Centang, Dropdown, Jawaban Singkat, Paragraf) + kategori + target role multi-pilih + fitur Duplikat + kontrol **Publikasikan / Tarik ke Draft**, (4) Halaman Responden Role A (kosong bila belum dipublikasikan, pengisian per kategori sekali jawab, record & detail jawaban read-only + Logout), serta (5) Halaman Hasil Responden dengan multi-chart interaktif (`recharts`: Bar, Pie, Donut, Line), detail jawaban responden, dan **Export Excel (`.xlsx`)** berbasis `exceljs` yang menyertakan grafik chart resolusi tinggi.
- **File Terkait:**
  - `backend/database/003_survey_system.sql`, `backend/src/lib/survey-guard.ts`, `backend/src/schemas/survey.schema.ts`, `backend/src/services/survey-auth.service.ts` (menyimpan group role kampus responden di JWT)
  - `backend/src/repositories/` (`survey-admin.repository.ts`, `survey-respondent.repository.ts`)
  - `backend/src/app/api/survey/admin/` (`categories/route.ts`, `categories/[id]/route.ts`, `categories/[id]/publish/route.ts`, `questions/route.ts`, `questions/[id]/route.ts`, `responses/route.ts`, `responses/[id]/route.ts`)
  - `backend/src/app/api/survey/my-surveys/` (`route.ts`, `[categoryId]/submit/route.ts`)
  - `frontend/package.json` (`recharts`, `exceljs`), `frontend/src/config/navigation.ts`, `frontend/src/schemas/survey.schema.ts`, `frontend/src/services/survey.service.ts`, `frontend/src/lib/survey-excel.ts`
  - `frontend/src/components/survey/` (`SurveyQuestionsManager.tsx`, `SurveyChartRenderer.tsx`, `SurveyResponsesManager.tsx`)
  - `frontend/src/app/(portal)/survey/admin/` (`questions/page.tsx`, `responses/page.tsx`), `frontend/src/app/survey/dashboard/page.tsx`
- **Dampak DB/API/UI:** 6 tabel `survey_*` aktif di `spmi_stmik_time`; alur penuh Draft → Publikasi → Responden Jawab 1x → Record & Analitik Multi-Chart + Export Excel aktif.
- **Verifikasi & QA:** `npm.cmd run build`, `npm.cmd run typecheck`, `npm.cmd run lint` (`0` errors, `0` warnings); E2E QA suite lokal (RBAC `403`, Draft tersembunyi, Publish flow, Submit `201`, Anti-double-submit `409`, Record jawaban tersimpan, Analitik & Detail Admin) seluruhnya lulus.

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

- **React Multi-Step Form Button Recycling (`Berikutnya` → `Kirim`):** Pada form multi-step, mengganti `<Button type="button">` ke `<Button type="submit">` tanpa `key` unik saat `sectionIndex` berubah dapat memicu native form submit pada klik yang sama. Solusi: gunakan `key` unik + `type="button"` eksplisit dengan `<form onSubmit={(e) => e.preventDefault()}>`.
