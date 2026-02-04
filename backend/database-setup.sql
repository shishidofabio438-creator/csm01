-- MySQL 数据库初始化脚本

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  region VARCHAR(100),
  avatar_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role),
  INDEX idx_users_region (region)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建医院表
CREATE TABLE IF NOT EXISTS hospitals (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  name VARCHAR(255) NOT NULL UNIQUE,
  province VARCHAR(100) NOT NULL,
  region VARCHAR(100) NOT NULL,
  manager_id CHAR(36),
  health_level VARCHAR(20) DEFAULT 'green',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_hospitals_region (region),
  INDEX idx_hospitals_province (province),
  INDEX idx_hospitals_manager_id (manager_id),
  INDEX idx_hospitals_health_level (health_level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建业务模块表
CREATE TABLE IF NOT EXISTS modules (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  hospital_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  reject_reason TEXT,
  start_date DATE NOT NULL,
  acceptance_status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_hospital_module (hospital_id, name),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  INDEX idx_modules_hospital_id (hospital_id),
  INDEX idx_modules_status (status),
  INDEX idx_modules_acceptance_status (acceptance_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建运营数据表
CREATE TABLE IF NOT EXISTS operational_data (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  module_id CHAR(36) NOT NULL,
  hospital_id CHAR(36) NOT NULL,
  date DATE NOT NULL,
  yesterday_usage INT DEFAULT 0,
  last_week_usage INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_module_date (module_id, date),
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  INDEX idx_operational_data_module_id (module_id),
  INDEX idx_operational_data_hospital_id (hospital_id),
  INDEX idx_operational_data_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建运营日志表
CREATE TABLE IF NOT EXISTS operation_logs (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  hospital_id CHAR(36) NOT NULL,
  date DATE NOT NULL,
  content TEXT NOT NULL,
  operator_id CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_operation_logs_hospital_id (hospital_id),
  INDEX idx_operation_logs_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建时间统计表
CREATE TABLE IF NOT EXISTS time_statistics (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  hospital_id CHAR(36) NOT NULL,
  module_id CHAR(36),
  year INT NOT NULL,
  week_number INT NOT NULL,
  time_spent_hours DECIMAL(10, 2) DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_time_stats (hospital_id, module_id, year, week_number),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  INDEX idx_time_statistics_hospital_id (hospital_id),
  INDEX idx_time_statistics_module_id (module_id),
  INDEX idx_time_statistics_year_week (year, week_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建常见问题表
CREATE TABLE IF NOT EXISTS faqs (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  title VARCHAR(500) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  status VARCHAR(50) DEFAULT 'draft',
  created_by CHAR(36),
  reviewed_by CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_faqs_status (status),
  INDEX idx_faqs_category (category),
  INDEX idx_faqs_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建缺陷表
CREATE TABLE IF NOT EXISTS bugs (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  hospital_id CHAR(36) NOT NULL,
  module_id CHAR(36),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  priority VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  assigned_to CHAR(36),
  created_by CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_bugs_hospital_id (hospital_id),
  INDEX idx_bugs_module_id (module_id),
  INDEX idx_bugs_status (status),
  INDEX idx_bugs_priority (priority),
  INDEX idx_bugs_assigned_to (assigned_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 创建Excel导入记录表
CREATE TABLE IF NOT EXISTS excel_imports (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  hospital_id CHAR(36) NOT NULL,
  file_name VARCHAR(500) NOT NULL,
  import_type VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL,
  error_message TEXT,
  imported_rows INT DEFAULT 0,
  created_by CHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_excel_imports_hospital_id (hospital_id),
  INDEX idx_excel_imports_status (status),
  INDEX idx_excel_imports_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入测试用户
INSERT INTO users (id, name, email, password_hash, role, region, created_at, updated_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Admin User', 'admin@example.com', '$2a$10$YIjlrPNoS01q1XVYvF3H2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUm', 'admin', 'Beijing', NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440002', 'Manager User', 'manager@example.com', '$2a$10$YIjlrPNoS01q1XVYvF3H2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUm', 'manager', 'Shanghai', NOW(), NOW()),
('550e8400-e29b-41d4-a716-446655440003', 'CSM User', 'csm@example.com', '$2a$10$YIjlrPNoS01q1XVYvF3H2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUm', 'csm', 'Guangzhou', NOW(), NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();
