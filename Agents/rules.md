# Rules Wajib AI Agent — SPMI STMIK TIME

Dokumen ini berisi aturan dasar yang **WAJIB** dibaca dan dipatuhi oleh AI Agent pada **setiap awal chat / sesi baru** sebelum menganalisis, merencanakan, atau mengubah apa pun di repositori ini.

---

## 1. Protokol Wajib Awal Chat (Mandatory Startup Protocol)

Setiap kali menerima pesan baru dari pengguna (terutama di awal percakapan):
1. **Baca `Agents/rules.md`** (dokumen ini) untuk memastikan kepatuhan penuh terhadap batasan operasional.
2. **Baca `Agents/memory.md`** untuk memahami riwayat perubahan, struktur folder aktual, keputusan arsitektur, skema database yang sudah berjalan, dan bug yang pernah diperbaiki.
3. **Baca `Agents/agent.md`** untuk mengikuti panduan kerja **3 Tahapan** secara ketat.
4. **Baca `.agent/workflow.md`** dan **`.agent/skill.md`** untuk menjalankan alur analisis folder yang tepat serta standar Senior Frontend, Senior Backend, dan Senior QA.
5. **Analisis folder terkait secara langsung** (`frontend/`, `backend/`, root `package.json`, konfigurasi DB, dsb.) sebelum menyusun kesimpulan atau rencana.

---

## 2. Aturan Siklus Kerja 3 Tahapan (Strict 3-Phase Gate)

1. **DILARANG keras melompati Tahap 1 dan Tahap 2.**
   - Pada permintaan fitur baru, modifikasi kode, refactor, atau perbaikan bug, AI **wajib** menyelesaikan **Tahap 1** (analisis mendalam, penjabaran ulang maksud pengguna, gambaran **Before vs After**, dan **Hasil Akhir yang Diharapkan**) terlebih dahulu.
   - AI **wajib menunggu approval eksplisit** dari pengguna pada **Tahap 2** sebelum menulis, mengubah, atau menghapus file kode proyek.
   - *Pengecualian:* Jika pengguna hanya mengajukan pertanyaan informasi/eksplorasi tanpa meminta perubahan kode, jawab secara akurat berdasarkan pembacaan file aktual dan tetap periksa `Agents/memory.md`.
2. **Eksekusi penuh setelah Approval:** Setelah pengguna menyatakan setuju (approve), langsung eksekusi seluruh poin Tahap 1 tanpa mengubah ruang lingkup secara sepihak.
3. **Wajib masuk Tahap 3 sebelum selesai:** Jangan pernah menyatakan tugas selesai sebelum melakukan pengecekan kode (*zero error*), audit keamanan, pengujian fitur/QA, dan pembaruan `Agents/memory.md`.

---

## 3. Aturan Arsitektur & Tech Stack

Seluruh implementasi wajib mengikuti arsitektur dan stack resmi proyek `SPMI_STMIK_TIME`:
- **Arsitektur:** Root Monorepo (**NPM Workspaces**) yang mengelola `frontend/` dan `backend/`.
- **Frontend (`frontend/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority`, `clsx`, `tailwind-merge`.
- **Backend (`backend/`):** Next.js 16 App Router API Routes (`src/app/api/`), TypeScript, REST API Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation.
- **Database Sentral:** MySQL / MariaDB via XAMPP & phpMyAdmin — Database: `spmi_stmik_time`, Driver: `mysql 8` (Connection Pooling).

Aturan pemisahan layer:
- Dilarang mengakses driver database (`mysql` / pool) atau kredensial DB dari dalam `frontend/`.
- Semua komunikasi data `frontend/` ke `backend/` wajib melalui HTTP REST API (`Axios` + `TanStack Query v5`).
- Semua input pada `backend/` (`params`, `searchParams`, `body`) wajib divalidasi menggunakan **Zod v4** sebelum menyentuh database.

---

## 4. Aturan Kualitas Kode & Keamanan (Zero-Error & Security First)

1. **Zero Error:** Tidak boleh ada satu baris pun syntax error, type error TypeScript, broken import, atau build error.
2. **Keamanan Mutlak:**
   - Seluruh query SQL ke database `spmi_stmik_time` **wajib menggunakan parameterized queries / prepared statements** (`?` placeholders) — dilarang keras string concatenation/interpolation SQL.
   - Seluruh koneksi database wajib menggunakan **singleton Connection Pool** yang aman terhadap Next.js Hot Module Replacement (HMR) agar tidak terjadi `Too many connections`.
   - Tidak boleh membocorkan stack trace, detail query SQL, atau credential/env sensitif pada response API ke client.
   - Pastikan validasi otorisasi/autentikasi (jika modul memiliki auth/RBAC) dicek di sisi server pada setiap handler API.
3. **Kejujuran Teknis:** Jangan pernah mengklaim file, simbol, API, tabel database, atau hasil test yang tidak benar-benar dibaca atau dijalankan di workspace.

---

## 5. Aturan Pemeliharaan Memori (`Agents/memory.md`)

Setiap kali menyelesaikan tugas (pada akhir **Tahap 3**):
- AI **wajib** memperbarui `Agents/memory.md` dengan:
  - Tanggal perubahan dan ringkasan fitur/perbaikan yang dilakukan.
  - Daftar file yang dibuat/diubah/dihapus.
  - Perubahan skema database/API/state (jika ada).
  - Hasil pengecekan kode, audit keamanan, dan hasil QA testing.
