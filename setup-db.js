const mysql = require('mysql2/promise');

async function setupDatabase() {
  try {
    // Create initial connection
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '1234'
    });
    
    // Create database
    await connection.query('CREATE DATABASE IF NOT EXISTS smartclean');
    console.log('✓ Database created');
    
    // Switch to smartclean database
    await connection.query('USE smartclean');
    
    // Create bins table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS bins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        location VARCHAR(255) NOT NULL,
        capacity INT NOT NULL DEFAULT 100,
        fill_level INT DEFAULT 0,
        status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Created bins table');
    
    // Create collections table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS collections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bin_id INT NOT NULL,
        collection_date DATETIME NOT NULL,
        weight DECIMAL(10, 2),
        status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bin_id) REFERENCES bins(id) ON DELETE CASCADE
      )
    `);
    console.log('✓ Created collections table');
    
    // Create users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE,
        email VARCHAR(100) UNIQUE,
        password VARCHAR(255),
        phone VARCHAR(20),
        type ENUM('worker', 'resident', 'admin') DEFAULT 'resident',
        route VARCHAR(255),
        area VARCHAR(255),
        address VARCHAR(255),
        role ENUM('admin', 'operator', 'viewer') DEFAULT 'viewer',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Created users table');
    
    // Create notifications table
    await connection.query(`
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
      )
    `);
    console.log('✓ Created notifications table');
    
    // Create complaints table
    await connection.query(`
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
      )
    `);
    console.log('✓ Created complaints table');
    
    // Insert sample bins
    await connection.query(`
      DELETE FROM bins
    `);
    await connection.query(`
      INSERT INTO bins (name, location, capacity, fill_level, status) VALUES
      ('Bin A', 'Main Street', 100, 45, 'active'),
      ('Bin B', 'Park Avenue', 100, 78, 'active'),
      ('Bin C', 'Central Plaza', 100, 92, 'active'),
      ('Bin D', 'West End', 100, 10, 'active')
    `);
    console.log('✓ Inserted sample bins');
    
    // Verify tables
    const [tables] = await connection.query("SHOW TABLES");
    console.log('\n✓ Database tables:');
    tables.forEach(t => console.log('  -', Object.values(t)[0]));
    
    const [bins] = await connection.query('SELECT COUNT(*) as count FROM bins');
    console.log(`\n✓ Total bins: ${bins[0].count}`);
    
    await connection.end();
    console.log('\n✓ Database setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

setupDatabase();
