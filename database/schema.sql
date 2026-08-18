-- Faculty Performance Appraisal System (FPAS) Database Schema
-- Run this in phpMyAdmin or MySQL CLI

CREATE DATABASE IF NOT EXISTS fpas_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fpas_db;

-- Staff Table
CREATE TABLE IF NOT EXISTS staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(100),
    department VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password VARCHAR(255) NOT NULL,
    date_of_joining DATE,
    qualification ENUM('UG', 'PG', 'PhD') DEFAULT 'PG',
    specialization VARCHAR(200),
    profile_photo VARCHAR(255) DEFAULT NULL,
    role ENUM('Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin') DEFAULT 'Faculty',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_employee_id (employee_id),
    INDEX idx_role (role),
    INDEX idx_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Academic Years Table
CREATE TABLE IF NOT EXISTS academic_years (
    id INT AUTO_INCREMENT PRIMARY KEY,
    year_name VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Appraisals Table
CREATE TABLE IF NOT EXISTS appraisals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id INT NOT NULL,
    academic_year_id INT NOT NULL,
    section_a_admin FLOAT DEFAULT 0,
    section_b_prof_dev FLOAT DEFAULT 0,
    section_c_academic FLOAT DEFAULT 0,
    section_d_research FLOAT DEFAULT 0,
    section_e_funded FLOAT DEFAULT 0,
    section_f_student FLOAT DEFAULT 0,
    section_g_perception FLOAT DEFAULT 0,
    total_score FLOAT DEFAULT 0,
    normalized_score FLOAT DEFAULT 0,
    sections_data JSON,
    status ENUM('Draft', 'Submitted', 'Under HOD Review', 'Under IQAC Review', 'Under Dean Review', 'Under Principal Review', 'Approved', 'Rejected') DEFAULT 'Draft',
    submitted_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
    INDEX idx_staff_year (staff_id, academic_year_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Approval Logs Table
CREATE TABLE IF NOT EXISTS approval_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appraisal_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewer_role ENUM('Faculty', 'HOD', 'IQAC', 'Dean', 'Principal') NOT NULL,
    action ENUM('Approved', 'Rejected', 'Commented', 'Submitted') NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (appraisal_id) REFERENCES appraisals(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_appraisal (appraisal_id),
    INDEX idx_reviewer (reviewer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Documents Table
CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    appraisal_id INT NOT NULL,
    section VARCHAR(50) NOT NULL,
    entry_index INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50),
    file_size INT,
    verified_by INT,
    verification_status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (appraisal_id) REFERENCES appraisals(id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_appraisal_section (appraisal_id, section)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    link VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Password Resets Table
CREATE TABLE IF NOT EXISTS password_resets (
    staff_id INT PRIMARY KEY,
    otp VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Gallery Photos Table
CREATE TABLE IF NOT EXISTS gallery_photos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50),
    file_size INT,
    caption VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    INDEX idx_staff (staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(100),
    entity_id INT,
    details JSON,
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    is_deleted TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_action (user_id, action),
    INDEX idx_created (created_at),
    INDEX idx_is_deleted (is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert Default Academic Years
INSERT IGNORE INTO academic_years (year_name, start_date, end_date, is_active) VALUES
('2024-2025', '2024-07-01', '2025-06-30', 1),
('2025-2026', '2025-07-01', '2026-06-30', 0);

-- Insert Default Admin Account (password: admin123)
INSERT IGNORE INTO staff (employee_id, full_name, designation, department, email, phone, password, date_of_joining, qualification, role) VALUES
('ADMIN001', 'System Administrator', 'Admin', 'IT', 'admin@fpas.edu', '9876543210', '$2y$10$7wtwjT2KdTImEklgvhad.OrXUCImGC1vBgsnAEvzIG2xXcAL2MSZ6', '2020-01-01', 'PG', 'Admin');

-- Sample Faculty (password: faculty123)
INSERT IGNORE INTO staff (employee_id, full_name, designation, department, email, phone, password, date_of_joining, qualification, specialization, role) VALUES
('FAC001', 'Dr. John Smith', 'Associate Professor', 'Computer Science', 'john@fpas.edu', '9876543211', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2018-06-15', 'PhD', 'Machine Learning', 'Faculty'),
('FAC002', 'Prof. Sarah Johnson', 'Professor', 'Computer Science', 'sarah@fpas.edu', '9876543212', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2015-08-01', 'PhD', 'Data Science', 'HOD'),
('FAC003', 'Dr. Michael Brown', 'Assistant Professor', 'Electronics', 'michael@fpas.edu', '9876543213', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2019-07-20', 'PhD', 'VLSI Design', 'Faculty'),
('FAC004', 'Dr. Emily Davis', 'Associate Professor', 'Mathematics', 'emily@fpas.edu', '9876543214', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2017-03-10', 'PhD', 'Applied Mathematics', 'IQAC'),
('FAC005', 'Prof. Robert Wilson', 'Dean', 'Engineering', 'robert@fpas.edu', '9876543215', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2012-01-15', 'PhD', 'Engineering Management', 'Dean'),
('FAC006', 'Prof. Linda Martinez', 'Principal', 'Administration', 'linda@fpas.edu', '9876543216', '$2y$10$/0tQVzlHc3k16CbpB2d93uRTqLiv7R9WHiu1GyZZ8YIHAN8TWQvmq', '2010-06-01', 'PhD', 'Educational Leadership', 'Principal');
