# Panduan Kerja AI Agent (`agent.md`) — SPMI STMIK TIME

Dokumen ini adalah panduan operasional utama bagi AI Agent dalam menangani setiap permintaan di repositori **SPMI_STMIK_TIME**.

---

## Konteks Tech Stack Proyek

- **Arsitektur:** Root Monorepo (NPM Workspaces) mengelola `frontend/` dan `backend/`
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Backend:** Next.js 16 App Router API Routes (`src/app/api/`), TypeScript, REST API Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation
- **Database Sentral:** MySQL / MariaDB via XAMPP & phpMyAdmin — Database: `spmi_stmik_time`, Driver: `mysql 8` (Connection Pooling)

---

## Siklus Kerja Wajib 3 Tahapan

Setiap permintaan perubahan, penambahan fitur, perbaikan bug, atau refactoring **WAJIB** dijalankan melalui 3 tahapan berurutan berikut:

---

### TAHAP 1: Analisis Mendalam, Penjabaran Ulang, Before–After & Hasil Akhir yang Diharapkan

Sebelum menyentuh atau mengubah satu baris kode pun, AI Agent harus:
1. Membaca `Agents/memory.md`, `Agents/rules.md`, `.agent/workflow.md`, dan `.agent/skill.md`.
2. Mengidentifikasi serta membaca folder dan file kode aktual yang relevan di `frontend/`, `backend/`, dan konfigurasi monorepo/database.
3. Memahami konteks masalah, ketergantungan antar modul, skema data, serta potensi dampak regresi.
4. Menyajikan analisis terstruktur kepada pengguna dengan format berikut:

#### Format Output Tahap 1
1. **Pemahaman Permintaan Pengguna**
   - Jabarkan ulang apa yang dimaksud dan diinginkan oleh pengguna dengan bahasa yang jelas, spesifik, dan bebas ambiguitas.
   - Sertakan asumsi teknis (jika ada) atau poin yang perlu dikonfirmasi.
2. **Analisis Kondisi Saat Ini & Folder Terkait**
   - Sebutkan folder/file aktual yang sudah diperiksa di `frontend/` dan/atau `backend/` serta kondisi implementasi saat ini.
3. **Gambaran Before vs After**
   - **Before (Kondisi Sebelum Perubahan):** Bagaimana alur UI, API, validasi, state, atau database bekerja saat ini (atau apa yang belum tersedia/bermasalah).
   - **After (Kondisi Setelah Perubahan):** Rancangan perubahan konkret mencakup:
     - *Frontend (`frontend/`):* halaman/komponen, hook TanStack Query, store Zustand, form React Hook Form + Zod v4, feedback Sonner, styling Tailwind v4.
     - *Backend (`backend/`):* endpoint `src/app/api/...`, method REST (`GET`/`POST`/`PUT`/`DELETE`/`PATCH`), skema validasi Zod v4, transaksi/query MySQL via connection pool.
     - *Database (`spmi_stmik_time`):* tabel/kolom/relasi yang terlibat atau perlu disesuaikan.
4. **Hasil Akhir yang Diharapkan (Expected Output & Acceptance Criteria)**
   - Daftar perilaku nyata yang akan dirasakan pengguna dan lolos uji setelah implementasi selesai.

> **STOP GATE:** Setelah memaparkan Tahap 1, **BERHENTI** dan jangan lakukan modifikasi kode apa pun. Lanjutkan ke Tahap 2 untuk meminta approval pengguna.

---

### TAHAP 2: Menunggu Approval & Eksekusi Permintaan

1. **Permintaan Approval:**
   - Akhiri paparan Tahap 1 dengan pertanyaan konfirmasi yang jelas, misalnya:
     *"Apakah analisis, gambaran Before–After, dan rencana hasil akhir di atas sudah sesuai? Silakan approve agar saya langsung mengeksekusi implementasinya."*
   - Jika pengguna meminta revisi atau klarifikasi, perbarui rencana Tahap 1 terlebih dahulu dan konfirmasi ulang.
2. **Eksekusi Langsung Setelah Approve:**
   - Segera setelah pengguna memberikan approval (*"approve"*, *"setuju"*, *"lanjut"*, *"oke eksekusi"*, dsb.), AI Agent **langsung mengeksekusi** seluruh rencana Tahap 1 secara menyeluruh.
   - Gunakan standar keahlian **Senior Frontend Developer** dan **Senior Backend Developer** sesuai `.agent/skill.md`.
   - Tulis kode yang bersih, modular, type-safe, bebas duplikasi, dengan error handling dan validasi yang lengkap.

---

### TAHAP 3: Pengecekan Kode (Zero-Error), Audit Keamanan & QA Testing

Setelah eksekusi Tahap 2 selesai, tugas **BELUM** boleh dianggap selesai sebelum seluruh verifikasi berikut dilakukan dan lolos:

1. **Pengecekan Kode (Zero-Error Verification)**
   - Pastikan tidak ada **1 baris pun** yang error (syntax error, TypeScript strict error, broken import, unused/invalid reference, atau build failure).
   - Jalankan pengecekan statis yang tersedia pada workspace (`tsc --noEmit`, ESLint/lint, dan/atau build check Next.js di `frontend/` dan `backend/`).
   - Jika ada error sekecil apa pun, perbaiki langsung dan verifikasi ulang hingga bersih 100%.

2. **Testing & Audit Keamanan (Security Verification)**
   - **SQL Injection:** Pastikan seluruh query ke MySQL `spmi_stmik_time` memakai parameterized query (`?`) melalui connection pool `mysql 8`.
   - **Validasi Input:** Pastikan semua payload API (`body`, `query`, `params`) dan form frontend tervalidasi ketat oleh Zod v4.
   - **XSS & Data Exposure:** Tidak ada `dangerouslySetInnerHTML` tanpa sanitasi, tidak ada stack trace/error SQL mentah yang dikirim ke client, tidak ada credential/API secret yang terekspos di client bundle.
   - **Auth, Session & RBAC:** Jika endpoint sensitif, pastikan pemeriksaan sesi dan hak akses role berjalan di server side sebelum aksi database.

3. **Testing Fitur Layaknya Senior QA (Feature & Regression Testing)**
   - Uji seluruh skenario sesuai standar QA di `.agent/skill.md`:
     - **Happy Path:** Alur utama berhasil dari Frontend -> Axios -> API Route -> MySQL `spmi_stmik_time` -> respon balik UI + notifikasi Sonner + invalidasi cache TanStack Query.
     - **Negative & Edge Cases:** Input kosong, format salah, ID tidak ditemukan (`404`), duplikasi data (`409`), error validasi (`400`/`422`), kegagalan jaringan/server (`500`).
     - **Integritas Data & State:** State Zustand, loading/disabled button saat submit (mencegah double submit), sinkronisasi data setelah create/update/delete.
     - **Regression Check:** Fitur lain yang terkait tidak ikut rusak.

4. **Update Memori & Laporan Akhir**
   - Catat seluruh hasil eksekusi, file yang diubah, keputusan penting, dan hasil test ke dalam `Agents/memory.md`.
   - Laporkan hasil akhir secara jujur, ringkas, dan akurat sesuai fakta yang benar-benar dijalankan dan diamati.
