-- Migrasi 007: Section EDOM Berulang Otomatis per Mata Kuliah & Dosen KRS Mahasiswa
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

-- 1. Penanda Section berulang per Mata Kuliah/Dosen KRS pada Master Section
ALTER TABLE `survey_categories`
  ADD COLUMN IF NOT EXISTS `is_krs_loop` TINYINT(1) NOT NULL DEFAULT 0 AFTER `sort_order`;

-- 2. Pilihan Skema KRS / Tahun Ajaran portal kampus pada Survey yang dipublikasikan
ALTER TABLE `survey_forms`
  ADD COLUMN IF NOT EXISTS `campus_skema_krs_id` INT UNSIGNED NULL AFTER `period_label`,
  ADD COLUMN IF NOT EXISTS `campus_skema_krs_label` VARCHAR(160) NULL AFTER `campus_skema_krs_id`;

-- 3. Konteks Mata Kuliah & Dosen per baris jawaban (target_skedul_id = 0 untuk soal non-KRS)
-- Catatan MariaDB/MySQL: tambahkan UNIQUE KEY baru (yang diawali response_id) terlebih dahulu
-- sebelum menghapus uq_survey_answer_resp_q agar FK fk_survey_answers_response tetap memiliki indeks pendukung.
ALTER TABLE `survey_response_answers`
  ADD COLUMN IF NOT EXISTS `target_skedul_id` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `question_id`,
  ADD COLUMN IF NOT EXISTS `target_dosen_id` INT UNSIGNED NULL AFTER `target_skedul_id`,
  ADD COLUMN IF NOT EXISTS `target_dosen_name` VARCHAR(160) NULL AFTER `target_dosen_id`,
  ADD COLUMN IF NOT EXISTS `target_matakuliah_id` INT UNSIGNED NULL AFTER `target_dosen_name`,
  ADD COLUMN IF NOT EXISTS `target_matakuliah_name` VARCHAR(200) NULL AFTER `target_matakuliah_id`,
  ADD COLUMN IF NOT EXISTS `target_kelas` VARCHAR(50) NULL AFTER `target_matakuliah_name`,
  ADD UNIQUE KEY IF NOT EXISTS `uq_survey_answer_resp_q_skedul` (`response_id`, `question_id`, `target_skedul_id`),
  ADD KEY IF NOT EXISTS `idx_survey_answers_dosen` (`target_dosen_id`),
  ADD KEY IF NOT EXISTS `idx_survey_answers_skedul` (`target_skedul_id`);

ALTER TABLE `survey_response_answers`
  DROP INDEX IF EXISTS `uq_survey_answer_resp_q`;
