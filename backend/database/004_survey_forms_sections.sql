-- Migrasi 004: Hierarki Survey (survey_forms) -> Section/Kategori (survey_categories) -> Pertanyaan (survey_questions)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

CREATE TABLE IF NOT EXISTS `survey_forms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(160) NOT NULL,
  `description` VARCHAR(500) NULL,
  `period_label` VARCHAR(80) NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `published_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_survey_forms_title` (`title`),
  KEY `idx_survey_forms_published` (`is_published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Jika sudah ada kategori sebelumnya, buat 1 survey induk default agar data existing tetap aman
INSERT INTO `survey_forms` (`title`, `description`, `period_label`, `is_published`)
SELECT 'Survey Kepuasan Layanan Kampus', 'Survey induk otomatis untuk section yang telah dibuat sebelumnya.', '2026', 0
FROM DUAL
WHERE EXISTS (SELECT 1 FROM `survey_categories` LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM `survey_forms` LIMIT 1);

-- Tambahkan kolom survey_id pada survey_categories (Section di dalam 1 Survey)
ALTER TABLE `survey_categories`
  ADD COLUMN IF NOT EXISTS `survey_id` INT UNSIGNED NULL AFTER `id`;

UPDATE `survey_categories`
SET `survey_id` = (SELECT `id` FROM `survey_forms` ORDER BY `id` ASC LIMIT 1)
WHERE `survey_id` IS NULL;

ALTER TABLE `survey_categories`
  MODIFY COLUMN `survey_id` INT UNSIGNED NOT NULL;

ALTER TABLE `survey_categories`
  DROP INDEX IF EXISTS `uq_survey_categories_name`,
  ADD UNIQUE KEY `uq_survey_cat_survey_name` (`survey_id`, `name`),
  ADD KEY `idx_survey_cat_survey_order` (`survey_id`, `sort_order`),
  ADD CONSTRAINT `fk_survey_categories_survey`
    FOREIGN KEY (`survey_id`) REFERENCES `survey_forms` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Perbarui survey_responses agar mengacu ke survey_id (1 responden = 1 kali submit per Survey)
ALTER TABLE `survey_responses`
  DROP FOREIGN KEY IF EXISTS `fk_survey_responses_category`,
  DROP INDEX IF EXISTS `uq_survey_response_cat_user`,
  DROP COLUMN IF EXISTS `category_id`,
  ADD COLUMN IF NOT EXISTS `survey_id` INT UNSIGNED NOT NULL AFTER `id`,
  ADD UNIQUE KEY `uq_survey_response_form_user` (`survey_id`, `respondent_username`),
  ADD CONSTRAINT `fk_survey_responses_survey`
    FOREIGN KEY (`survey_id`) REFERENCES `survey_forms` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;
