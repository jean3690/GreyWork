-- GreyWork 控制面数据库脚本（MySQL 8.4）
-- 由 back/grey/src/main/resources/db/migration 下的 14 个 Flyway 迁移按版本顺序生成，
-- 等价于在空库上执行全部迁移后的最终结构，共 17 张业务表。
-- 用法：mysql -u root -p < db.sql

CREATE DATABASE IF NOT EXISTS `grey` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `grey`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_user` (
  `id` bigint NOT NULL,
  `email` varchar(255) NOT NULL,
  `display_name` varchar(128) NOT NULL DEFAULT '',
  `status` varchar(32) NOT NULL DEFAULT 'active',
  `role` varchar(16) NOT NULL DEFAULT 'user',
  `password_hash` varchar(100) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_user_email` (`email`),
  KEY `idx_app_user_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_log` (
  `id` bigint NOT NULL,
  `actor_id` bigint DEFAULT NULL,
  `actor_email` varchar(255) NOT NULL,
  `action` varchar(64) NOT NULL,
  `target_type` varchar(32) NOT NULL,
  `target_id` bigint DEFAULT NULL,
  `detail` varchar(1024) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_log_created` (`created_at` DESC),
  KEY `idx_audit_log_target` (`target_type`,`target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `automation_due` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `task_id` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL DEFAULT '',
  `target` varchar(255) NOT NULL DEFAULT '',
  `intent` text NOT NULL,
  `acp_provider_id` varchar(64) DEFAULT NULL,
  `execution` varchar(16) NOT NULL DEFAULT 'host',
  `host_device_id` bigint DEFAULT NULL,
  `model` varchar(128) DEFAULT NULL,
  `due_at` datetime(3) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'pending',
  `claimed_by` bigint DEFAULT NULL,
  `claimed_at` datetime(3) DEFAULT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `run_id` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_automation_due` (`user_id`,`task_id`,`due_at`),
  KEY `idx_automation_due_pull` (`user_id`,`execution`,`status`,`due_at`),
  KEY `idx_automation_due_host` (`user_id`,`host_device_id`,`status`,`due_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `automation_run` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `task_id` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL DEFAULT '',
  `status` varchar(16) NOT NULL DEFAULT 'running',
  `detail` text,
  `session_id` varchar(128) DEFAULT NULL,
  `mode` varchar(16) NOT NULL DEFAULT 'host',
  `output` mediumtext,
  `artifact_object_id` bigint DEFAULT NULL,
  `started_at` datetime(3) DEFAULT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_automation_run_user` (`user_id`,`created_at`),
  KEY `idx_automation_run_task` (`user_id`,`task_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `automation_task` (
  `id` varchar(64) NOT NULL,
  `user_id` bigint NOT NULL,
  `name` varchar(128) NOT NULL DEFAULT '',
  `schedule` varchar(128) NOT NULL DEFAULT '',
  `cron_expr` varchar(96) DEFAULT NULL,
  `once_at` datetime(3) DEFAULT NULL,
  `acp_provider_id` varchar(64) DEFAULT NULL,
  `target` varchar(255) NOT NULL DEFAULT '',
  `intent` text NOT NULL,
  `execution` varchar(16) NOT NULL DEFAULT 'host',
  `host_device_id` bigint DEFAULT NULL,
  `model` varchar(128) DEFAULT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '0',
  `last_run_at` datetime(3) DEFAULT NULL,
  `next_run_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  `offline_policy` varchar(16) NOT NULL DEFAULT 'replay',
  PRIMARY KEY (`user_id`,`id`),
  KEY `idx_automation_task_due` (`enabled`,`next_run_at`),
  KEY `idx_automation_task_user` (`user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `catalog_item` (
  `id` bigint NOT NULL,
  `kind` varchar(16) NOT NULL COMMENT 'skill | mcp',
  `item_ref` varchar(200) NOT NULL COMMENT 'æŠ€èƒ½: owner/repo/skillï¼›MCP: æœåŠ¡å™¨å',
  `slug` varchar(96) NOT NULL COMMENT 'æŠ€èƒ½: skill_idï¼›MCP: åŒ item_ref',
  `name` varchar(128) NOT NULL,
  `title` varchar(128) DEFAULT NULL,
  `description` varchar(512) DEFAULT NULL,
  `installs` int NOT NULL DEFAULT '0',
  `payload` longtext NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_catalog_item_ref` (`kind`,`item_ref`),
  KEY `idx_catalog_item_list` (`kind`,`enabled`,`installs`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `channel_binding` (
  `id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `platform` varchar(32) NOT NULL,
  `account_ref` varchar(191) NOT NULL,
  `host_device_id` bigint DEFAULT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `secret_hash` char(64) NOT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_channel_binding_account` (`user_id`,`platform`,`account_ref`),
  KEY `idx_channel_binding_host` (`host_device_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `channel_message` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `binding_id` bigint NOT NULL,
  `platform` varchar(32) NOT NULL,
  `external_id` varchar(191) NOT NULL,
  `payload` json DEFAULT NULL,
  `received_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_channel_message_external` (`binding_id`,`external_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `host_instance` (
  `device_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `name` varchar(128) NOT NULL DEFAULT '',
  `version` varchar(64) NOT NULL DEFAULT '',
  `capabilities` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`device_id`),
  KEY `idx_host_instance_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `llm_key` (
  `id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `provider` varchar(32) NOT NULL,
  `label` varchar(64) NOT NULL,
  `base_url` varchar(255) NOT NULL,
  `secret_cipher` varchar(1024) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `last_used_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_llm_key_label` (`user_id`,`provider`,`label`),
  KEY `idx_llm_key_pool` (`user_id`,`provider`,`status`,`last_used_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `llm_usage` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `key_id` bigint DEFAULT NULL,
  `provider` varchar(32) NOT NULL DEFAULT '',
  `model` varchar(128) NOT NULL DEFAULT '',
  `prompt_tokens` int NOT NULL DEFAULT '0',
  `completion_tokens` int NOT NULL DEFAULT '0',
  `total_tokens` int NOT NULL DEFAULT '0',
  `status` varchar(16) NOT NULL DEFAULT 'ok',
  `http_status` int NOT NULL DEFAULT '0',
  `latency_ms` bigint NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_llm_usage_user` (`user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `storage_object` (
  `id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `bucket` varchar(96) NOT NULL,
  `object_key` varchar(512) NOT NULL,
  `name` varchar(255) NOT NULL DEFAULT '',
  `content_type` varchar(128) NOT NULL DEFAULT 'application/octet-stream',
  `size_bytes` bigint NOT NULL DEFAULT '0',
  `sha256` char(64) DEFAULT NULL,
  `kind` varchar(32) NOT NULL DEFAULT 'file',
  `visibility` varchar(16) NOT NULL DEFAULT 'private',
  `status` varchar(16) NOT NULL DEFAULT 'pending',
  `source` varchar(32) NOT NULL DEFAULT 'upload',
  `created_at` datetime(3) NOT NULL,
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_storage_object_key` (`bucket`,`object_key`),
  KEY `idx_storage_object_user` (`user_id`,`created_at`),
  KEY `idx_storage_object_pending` (`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sync_change` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `kind` varchar(32) NOT NULL,
  `object_id` varchar(128) NOT NULL,
  `deleted` tinyint(1) NOT NULL DEFAULT '0',
  `payload` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sync_change_user` (`user_id`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sync_object` (
  `user_id` bigint NOT NULL,
  `kind` varchar(32) NOT NULL,
  `object_id` varchar(128) NOT NULL,
  `revision` bigint NOT NULL,
  `deleted` tinyint(1) NOT NULL DEFAULT '0',
  `payload` json DEFAULT NULL,
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`user_id`,`kind`,`object_id`),
  KEY `idx_sync_object_revision` (`user_id`,`revision`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_device` (
  `id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `name` varchar(128) NOT NULL DEFAULT '',
  `platform` varchar(32) NOT NULL DEFAULT '',
  `public_key` varchar(512) DEFAULT NULL,
  `last_seen_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_device_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_identity` (
  `id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `provider` varchar(32) NOT NULL,
  `subject` varchar(191) NOT NULL,
  `created_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_identity_provider_subject` (`provider`,`subject`),
  KEY `idx_user_identity_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


SET FOREIGN_KEY_CHECKS = 1;
