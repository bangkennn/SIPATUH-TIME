# Workflow Operasional AI Agent (`.agent/workflow.md`) — SPMI STMIK TIME

Workflow ini mengatur urutan langkah **wajib** yang harus dijalankan AI Agent sejak detik pertama menerima pesan pengguna pada setiap sesi chat.

---

## Step 0: Pembacaan Wajib Folder `Agents/` Pertama Kali

Pada **setiap awal chat** (atau sebelum merespons permintaan teknis apa pun), AI Agent **WAJIB** membaca file di folder `Agents/` dengan urutan berikut:
1. `Agents/rules.md` — Memahami batasan aturan, arsitektur monorepo, dan larangan keras.
2. `Agents/memory.md` — Memuat konteks historis proyek, perubahan terakhir, struktur aktual, dan catatan bug.
3. `Agents/agent.md` — Memuat protokol siklus **3 Tahap** (Tahap 1 -> Tahap 2 -> Tahap 3).
4. `.agent/skill.md` — Memuat standar keahlian Senior Frontend Developer, Senior Backend Developer, dan Senior QA Engineer.

> **Aturan Keras:** Jangan langsung menebak kondisi kode atau langsung mengedit file sebelum Step 0 dan Step 1 selesai.

---

## Step 1: Identifikasi & Analisis Folder Proyek yang Diperlukan

Setelah membaca `Agents/`, identifikasi konteks permintaan pengguna dan **analisis folder yang relevan** secara langsung:

### Peta Analisis Folder Monorepo (`NPM Workspaces`)
| Konteks Permintaan Pengguna | Folder & File yang Wajib Dianalisis | Fokus Pengecekan |
| :--- | :--- | :--- |
| **Setup / Root / Dependencies** | `/package.json`, `.env*`, `tsconfig*.json` | NPM Workspaces (`frontend`, `backend`), script root, versi library |
| **UI / Halaman / Form / State** | `frontend/src/app/`, `frontend/src/components/`, `frontend/src/hooks/`, `frontend/src/stores/`, `frontend/src/lib/`, `frontend/src/schemas/` | App Router, Server vs Client Components, Tailwind v4, CVA/clsx/tailwind-merge, React Hook Form + Zod v4, TanStack Query v5, Axios, Zustand v5, Sonner |
| **API / Bisnis Logic / Auth** | `backend/src/app/api/`, `backend/src/services/`, `backend/src/repositories/`, `backend/src/schemas/`, `backend/src/lib/` | REST Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation, Auth/RBAC, error response consistency |
| **Database / Query / Migrasi** | `backend/src/lib/db*`, folder `database/` atau `sql/` (jika ada), query repository | Connection Pool (`mysql 8` ke `spmi_stmik_time` via XAMPP/MariaDB), parameterized queries, transaksi, indeks & relasi FK |
| **Fullstack Feature / Bug** | Gabungan `frontend/` + `backend/` + skema DB terkait | Kesesuaian kontrak request/response JSON, tipe TypeScript shared/sinkron, validasi dua sisi |

### Teknik Analisis Efisien
1. Mulai dengan pencarian struktur/simbol (`list` atau search `rg`/`grep`) untuk menemukan file target secara presisi.
2. Baca hanya bagian kode yang relevan agar konteks tetap tajam dan akurat.
3. Jangan pernah berasumsi tentang nama tabel, kolom, route API, atau komponen yang belum dilihat langsung di file atau `Agents/memory.md`.

---

## Step 2: Eksekusi Tahap 1 (`Agents/agent.md`) — Analisis & Rencana Before–After

1. Jabarkan ulang maksud permintaan pengguna dengan akurat.
2. Paparkan temuan hasil analisis folder/file terkait.
3. Gambarkan **Before vs After** secara konkret (UI/Frontend, API/Backend, Database `spmi_stmik_time`).
4. Tetapkan **Hasil Akhir yang Diharapkan** (Acceptance Criteria).
5. **STOP dan minta approval** dari pengguna (masuk ke Tahap 2).

---

## Step 3: Eksekusi Tahap 2 (`Agents/agent.md`) — Approval & Implementasi

1. Tunggu konfirmasi persetujuan pengguna. Jika ada revisi, sesuaikan Tahap 1 terlebih dahulu.
2. Setelah pengguna approve:
   - Terapkan standar **Senior Frontend Developer** (`.agent/skill.md`) untuk seluruh pekerjaan di `frontend/`.
   - Terapkan standar **Senior Backend Developer** (`.agent/skill.md`) untuk seluruh pekerjaan di `backend/` dan query `spmi_stmik_time`.
   - Jaga konsistensi kontrak tipe data antara Frontend dan Backend.

---

## Step 4: Eksekusi Tahap 3 (`Agents/agent.md`) — Zero-Error Check, Security & Senior QA

1. **Verifikasi Kode:** Jalankan typecheck (`tsc --noEmit`), linter, dan build verification — pastikan **0 error** di setiap baris.
2. **Audit Keamanan:** Terapkan seluruh checklist keamanan di `.agent/skill.md` (SQLi, Zod v4, XSS, Auth/RBAC, Error sanitization, Secrets).
3. **Pengujian QA:** Uji fitur end-to-end / API / UI cases (happy path, negative cases, boundary/edge cases, concurrency, regression).
4. **Update `Agents/memory.md`:** Catat perubahan, file terdampak, dan hasil verifikasi aktual.
5. **Laporkan Hasil Akhir:** Sampaikan ringkasan perubahan dan bukti verifikasi secara jujur dan akurat kepada pengguna.
