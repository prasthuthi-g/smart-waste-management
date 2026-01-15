const mysql = require('mysql2/promise');

async function checkDatabase() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '1234',
      database: 'smartclean'
    });
    
    console.log('✓ Connected to database\n');
    
    // Check tables
    const [tables] = await connection.query("SHOW TABLES");
    console.log('Tables:');
    tables.forEach(t => console.log(' -', Object.values(t)[0]));
    
    // Check users table
    console.log('\n--- Users Table ---');
    const [users] = await connection.query("SELECT * FROM users");
    console.log(`Total users: ${users.length}`);
    if (users.length > 0) {
      console.log(users);
    } else {
      console.log('No users found');
    }
    
    // Check bins table
    console.log('\n--- Bins Table ---');
    const [bins] = await connection.query("SELECT * FROM bins");
    console.log(`Total bins: ${bins.length}`);
    if (bins.length > 0) {
      console.log(bins);
    } else {
      console.log('No bins found');
    }
    
    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkDatabase();
