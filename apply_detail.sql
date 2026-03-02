USE jobportal;

-- ================= JOBS TABLE =================
CREATE TABLE jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  location VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= APPLICATION TABLE =================
CREATE TABLE IF NOT EXISTS apply_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  email VARCHAR(150) NOT NULL,
  native_location VARCHAR(100),
  preferred_location VARCHAR(100),
  job_title VARCHAR(150),
  resume VARCHAR(255),
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ================= CHECK TABLES =================
SHOW TABLES;

DESCRIBE jobs;
DESCRIBE apply_detail;

SELECT * FROM jobs;
SELECT * FROM apply_detail;