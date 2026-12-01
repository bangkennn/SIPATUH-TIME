-- Migrasi Keamanan: Revokasi Sesi JWT Instan via token_version
-- Target Database: spmi_stmik_time (MariaDB / MySQL 8)

USE `spmi_stmik_time`;

ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `token_version` INT UNSIGNED NOT NULL DEFAULT 1
  AFTER `is_active`;
