-- Migrasi 005: Pisahkan Master Section (survey_categories) dari Survey (survey_forms)
-- via tabel pivot many-to-many survey_form_sections agar Section reusable lintas Survey.
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

CREATE TABLE IF NOT EXISTS `survey_form_sections` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `survey_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sfs_survey_category` (`survey_id`, `category_id`),
  KEY `idx_sfs_survey_order` (`survey_id`, `sort_order`),
  CONSTRAINT `fk_sfs_survey`
    FOREIGN KEY (`survey_id`) REFERENCES `survey_forms` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sfs_category`
    FOREIGN KEY (`category_id`) REFERENCES `survey_categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pindahkan relasi existing survey_categories.survey_id ke tabel pivot survey_form_sections
INSERT IGNORE INTO `survey_form_sections` (`survey_id`, `category_id`, `sort_order`)
SELECT `survey_id`, `id`, GREATEST(`sort_order`, 1)
FROM `survey_categories`
WHERE `survey_id` IS NOT NULL;

-- Lepaskan ketergantungan survey_categories dari 1 survey agar menjadi Master Section independen
ALTER TABLE `survey_categories`
  DROP FOREIGN KEY IF EXISTS `fk_survey_categories_survey`,
  DROP INDEX IF EXISTS `uq_survey_cat_survey_name`,
  DROP INDEX IF EXISTS `idx_survey_cat_survey_order`,
  DROP INDEX IF EXISTS `idx_survey_categories_published`,
  DROP COLUMN IF EXISTS `survey_id`,
  DROP COLUMN IF EXISTS `is_published`,
  DROP COLUMN IF EXISTS `published_at`,
  ADD UNIQUE KEY `uq_survey_categories_name` (`name`);
