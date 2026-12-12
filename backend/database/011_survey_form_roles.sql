-- Migrasi 011: Pengaturan Target Role Penerima di Tingkat Publikasi Survey (survey_form_roles)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

CREATE TABLE IF NOT EXISTS `survey_form_roles` (
  `survey_id` INT UNSIGNED NOT NULL,
  `role_code` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`survey_id`, `role_code`),
  KEY `idx_survey_form_roles_code` (`role_code`),
  CONSTRAINT `fk_survey_form_roles_survey`
    FOREIGN KEY (`survey_id`) REFERENCES `survey_forms` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Backfill target role untuk survey yang sudah ada berdasarkan target role pertanyaan pada section terpasangnya
INSERT IGNORE INTO `survey_form_roles` (`survey_id`, `role_code`)
SELECT DISTINCT sfs.survey_id, qr.role_code
FROM `survey_form_sections` sfs
INNER JOIN `survey_questions` q ON q.category_id = sfs.category_id AND q.is_active = 1
INNER JOIN `survey_question_roles` qr ON qr.question_id = q.id;
