---
trigger: always_on
---

# Aturan Wajib Setiap Awal Chat — SPMI STMIK TIME

Aturan ini **WAJIB** diterapkan pada **setiap awal percakapan / permintaan pengguna** di workspace `SPMI_STMIK_TIME`:

1. **Baca Folder `Agents/` & `.agent/` Pertama Kali:**
   - Sebelum menganalisis atau merespons permintaan teknis, WAJIB baca:
     - `Agents/rules.md`
     - `Agents/memory.md`
     - `Agents/agent.md`
     - `.agent/workflow.md`
     - `.agent/skill.md`
2. **Analisis Folder yang Diperlukan:**
   - Periksa folder proyek aktual (`frontend/`, `backend/`, root `package.json`, skema/query DB `spmi_stmik_time`) yang relevan dengan permintaan sebelum menyusun kesimpulan atau rencana.
3. **Wajib Ikuti Siklus 3 Tahap (`Agents/agent.md`):**
   - **Tahap 1:** Analisis permintaan pengguna, jabarkan ulang maksud pengguna, tampilkan gambaran **Before vs After**, dan jelaskan **Hasil Akhir yang Diharapkan**. Dilarang mengedit kode pada tahap ini.
   - **Tahap 2:** Minta dan tunggu **approval** pengguna; setelah disetujui, eksekusi penuh sesuai standar **Senior Frontend & Backend Developer** di `.agent/skill.md`.
   - **Tahap 3:** Lakukan **pengecekan kode (0 error)**, **audit & testing keamanan**, serta **testing fitur layaknya Senior QA**; lalu perbarui `Agents/memory.md` sebelum menyampaikan hasil akhir.
4. **Tech Stack Resmi:**
   - Monorepo NPM Workspaces (`frontend/` + `backend/`)
   - Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority`, `clsx`, `tailwind-merge`
   - Backend: Next.js 16 App Router API Routes (`src/app/api/`), TypeScript, REST Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4
   - Database Sentral: MySQL / MariaDB (XAMPP & phpMyAdmin), DB `spmi_stmik_time`, Driver `mysql 8` (Connection Pooling)
