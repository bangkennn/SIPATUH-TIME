-- Sistem Survey Terpadu SIPATUH (Kategori, Bank Pertanyaan, Target Role, Publikasi, & Record Responden)
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8, utf8mb4_unicode_ci)

USE `spmi_stmik_time`;

CREATE TABLE IF NOT EXISTS `survey_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `published_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_survey_categories_name` (`name`),
  KEY `idx_survey_categories_published` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `survey_questions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `question_text` TEXT NOT NULL,
  `helper_text` VARCHAR(255) NULL,
  `question_type` ENUM('likert', 'multiple_choice', 'checkbox', 'dropdown', 'short_text', 'long_text') NOT NULL DEFAULT 'likert',
  `scale_min` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `scale_max` TINYINT UNSIGNED NOT NULL DEFAULT 5,
  `scale_min_label` VARCHAR(80) NULL DEFAULT 'Sangat Tidak Puas',
  `scale_max_label` VARCHAR(80) NULL DEFAULT 'Sangat Puas',
  `is_required` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_survey_questions_category` (`category_id`, `is_active`, `sort_order`),
  CONSTRAINT `fk_survey_questions_category`
    FOREIGN KEY (`category_id`) REFERENCES `survey_categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `survey_question_options` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `question_id` INT UNSIGNED NOT NULL,
  `option_label` VARCHAR(200) NOT NULL,
  `option_value` VARCHAR(100) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_survey_options_question` (`question_id`, `sort_order`),
  CONSTRAINT `fk_survey_options_question`
    FOREIGN KEY (`question_id`) REFERENCES `survey_questions` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `survey_question_roles` (
  `question_id` INT UNSIGNED NOT NULL,
  `role_code` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`question_id`, `role_code`),
  KEY `idx_survey_roles_code` (`role_code`),
  CONSTRAINT `fk_survey_roles_question`
    FOREIGN KEY (`question_id`) REFERENCES `survey_questions` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `survey_responses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `respondent_username` VARCHAR(100) NOT NULL,
  `respondent_name` VARCHAR(150) NOT NULL,
  `respondent_role` VARCHAR(50) NOT NULL,
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_survey_response_cat_user` (`category_id`, `respondent_username`),
  KEY `idx_survey_responses_role` (`respondent_role`),
  KEY `idx_survey_responses_submitted` (`submitted_at`),
  CONSTRAINT `fk_survey_responses_category`
    FOREIGN KEY (`category_id`) REFERENCES `survey_categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `survey_response_answers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `response_id` INT UNSIGNED NOT NULL,
  `question_id` INT UNSIGNED NOT NULL,
  `answer_text` TEXT NULL,
  `answer_numeric` DECIMAL(10,2) NULL,
  `answer_json` TEXT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_survey_answer_resp_q` (`response_id`, `question_id`),
  KEY `idx_survey_answers_question` (`question_id`),
  CONSTRAINT `fk_survey_answers_response`
    FOREIGN KEY (`response_id`) REFERENCES `survey_responses` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_survey_answers_question`
    FOREIGN KEY (`question_id`) REFERENCES `survey_questions` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
