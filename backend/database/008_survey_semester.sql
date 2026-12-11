-- Migrasi 008: Penambahan Kolom Semester (Ganjil / Genap) pada Survey Forms
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

ALTER TABLE `survey_forms`
  ADD COLUMN IF NOT EXISTS `semester` VARCHAR(20) NULL AFTER `period_label`;
