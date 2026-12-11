-- Migrasi 010: Perluas Kolom Keterangan Section & Petunjuk Pertanyaan menjadi TEXT (Maks 5.000 Karakter)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

ALTER TABLE `survey_categories`
  MODIFY COLUMN `description` TEXT NULL;

ALTER TABLE `survey_questions`
  MODIFY COLUMN `helper_text` TEXT NULL;
