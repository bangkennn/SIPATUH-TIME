-- Migrasi 009: Perluas Kolom Deskripsi Survey menjadi TEXT (Mendukung Surat Pengantar Panjang)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

ALTER TABLE `survey_forms`
  MODIFY COLUMN `description` TEXT NULL;
