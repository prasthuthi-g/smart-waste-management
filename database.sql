-- Create SmartClean database tables

-- Bins table (for waste bins)
CREATE TABLE IF NOT EXISTS bins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(255) NOT NULL,
  capacity INT NOT NULL DEFAULT 100,
  fill_level INT DEFAULT 0,
  status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Collections table (for waste collection records)
CREATE TABLE IF NOT EXISTS collections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bin_id INT NOT NULL,
  collection_date DATETIME NOT NULL,
  weight DECIMAL(10, 2),
  status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bin_id) REFERENCES bins(id) ON DELETE CASCADE
);

-- Users table (for system users)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  type ENUM('worker', 'resident', 'admin') DEFAULT 'resident',
  route VARCHAR(255),
  area VARCHAR(255),
  address VARCHAR(255),
  role ENUM('admin', 'operator', 'viewer') DEFAULT 'viewer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table (for waste collection notifications)
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  area VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  worker_id INT,
  worker_name VARCHAR(100),
  route VARCHAR(255),
  status ENUM('sent', 'pending', 'cancelled') DEFAULT 'sent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Complaints table (for resident complaints)
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  resident_id INT,
  resident_name VARCHAR(100),
  email VARCHAR(100),
  area VARCHAR(255),
  address VARCHAR(255),
  complaint_type VARCHAR(100),
  message TEXT,
  status ENUM('pending', 'resolved', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Sample data
INSERT INTO bins (name, location, capacity, fill_level, status) VALUES
('Bin A', 'Main Street', 100, 45, 'active'),
('Bin B', 'Park Avenue', 100, 78, 'active'),
('Bin C', 'Central Plaza', 100, 92, 'active'),
('Bin D', 'West End', 100, 10, 'active');
