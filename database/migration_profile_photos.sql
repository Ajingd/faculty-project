-- Migration: Multi-photo profile system + default avatars
-- Run this after the base schema

USE fpas_db;

-- New table for multiple profile photos per staff member
CREATE TABLE IF NOT EXISTS profile_photos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    filter_settings JSON DEFAULT NULL,
    is_active TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_staff_active (staff_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add default avatar column to staff table
ALTER TABLE staff ADD COLUMN profile_avatar VARCHAR(50) DEFAULT NULL AFTER profile_photo;

-- Migrate existing profile_photo entries into profile_photos table
INSERT INTO profile_photos (staff_id, file_name, is_active)
SELECT id, profile_photo, 1
FROM staff
WHERE profile_photo IS NOT NULL AND profile_photo != '';
