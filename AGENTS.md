# Wajib Dibaca Setiap Awal Chat — SPMI STMIK TIME

File ini aktif secara otomatis pada root repositori **SPMI STMIK TIME**. Setiap AI Agent **WAJIB** mematuhi protokol berikut pada **setiap awal chat / permintaan baru**:

## 1. Baca Folder `Agents/` dan `.agent/` Pertama Kali
Sebelum menganalisis, menjawab teknis, atau mengubah kode apa pun, **WAJIB** membaca:
1. `Agents/rules.md` — Aturan wajib AI Agent & batasan keamanan/arsitektur.
2. `Agents/memory.md` — Memori historis seluruh perubahan, struktur aktual, ADR, dan catatan bug.
3. `Agents/agent.md` — Panduan siklus kerja wajib **3 Tahapan**.
4. `.agent/workflow.md` — Alur pembacaan `Agents/` dan analisis folder proyek terkait (`frontend/`, `backend/`, DB).
5. `.agent/skill.md` — Definisi skill **Senior Frontend Developer**, **Senior Backend Developer**, dan **Senior QA Engineer**.

## 2. Ringkasan Wajib Siklus 3 Tahap (`Agents/agent.md`)
- **Tahap 1 (Analisis & Rencana):** Analisis permintaan + kode folder terkait, jabarkan ulang maksud pengguna, tampilkan gambaran **Before vs After**, dan jelaskan **Hasil Akhir yang Diharapkan**. **Dilarang mengedit kode di tahap ini.**
- **Tahap 2 (Approval & Eksekusi):** Minta dan tunggu **approval** pengguna terlebih dahulu. Setelah disetujui, langsung eksekusi rencana Tahap 1 sesuai standar `.agent/skill.md`.
- **Tahap 3 (Code Check, Security & QA Testing):** Pastikan **0 baris error** (typecheck/lint/build), lakukan **testing keamanan** (SQLi, Zod v4, XSS, Auth/RBAC, sanitasi error), lakukan **testing fitur layaknya Senior QA**, lalu **perbarui `Agents/memory.md`**.

## 3. Tech Stack Resmi Proyek
- **Arsitektur:** Root Monorepo (**NPM Workspaces**) mengelola `frontend/` dan `backend/`
- **Frontend (`frontend/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner, TanStack Query v5, Axios, Zustand v5, React Hook Form, Zod v4, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Backend (`backend/`):** Next.js 16 App Router API Routes (`src/app/api/`), TypeScript, REST API Handlers (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), Zod v4 validation
- **Database Sentral:** MySQL / MariaDB via XAMPP & phpMyAdmin — Database: `spmi_stmik_time`, Driver: `mysql 8` (Connection Pooling)
