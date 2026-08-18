-- Migration: Add is_deleted column to audit_logs for soft delete support
-- Run this once on existing database

ALTER TABLE audit_logs ADD COLUMN is_deleted TINYINT(1) DEFAULT 0 AFTER user_agent;
ALTER TABLE audit_logs ADD INDEX idx_is_deleted (is_deleted);
