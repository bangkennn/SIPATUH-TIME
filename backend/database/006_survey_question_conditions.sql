-- Migrasi 006: Sistem Logika Bersyarat (Conditional Logic / Pertanyaan Lanjutan)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

ALTER TABLE `survey_questions`
  ADD COLUMN IF NOT EXISTS `parent_question_id` INT UNSIGNED NULL AFTER `is_active`,
  ADD COLUMN IF NOT EXISTS `trigger_answer_value` VARCHAR(255) NULL AFTER `parent_question_id`,
  ADD KEY `idx_survey_questions_parent` (`parent_question_id`),
  ADD CONSTRAINT `fk_survey_questions_parent`
    FOREIGN KEY (`parent_question_id`) REFERENCES `survey_questions` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
