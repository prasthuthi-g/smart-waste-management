const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
// Don't use express.static here - we'll handle static files after API routes

// MySQL Connection Pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '1234',
  database: 'smartclean',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

// Get all bins
app.get('/api/bins', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.query('SELECT * FROM bins');
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error('Error fetching bins:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add new bin
app.post('/api/bins', async (req, res) => {
  try {
    const { name, location, capacity, status } = req.body;
    const connection = await pool.getConnection();
    const [result] = await connection.query(
      'INSERT INTO bins (name, location, capacity, status) VALUES (?, ?, ?, ?)',
      [name, location, capacity, status || 'active']
    );
    connection.release();
    res.json({ id: result.insertId, message: 'Bin added successfully' });
  } catch (error) {
    console.error('Error adding bin:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update bin status
app.put('/api/bins/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, fill_level } = req.body;
    const connection = await pool.getConnection();
    await connection.query(
      'UPDATE bins SET status = ?, fill_level = ? WHERE id = ?',
      [status, fill_level, id]
    );
    connection.release();
    res.json({ message: 'Bin updated successfully' });
  } catch (error) {
    console.error('Error updating bin:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete bin
app.delete('/api/bins/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    await connection.query('DELETE FROM bins WHERE id = ?', [id]);
    connection.release();
    res.json({ message: 'Bin deleted successfully' });
  } catch (error) {
    console.error('Error deleting bin:', error);
    res.status(500).json({ error: error.message });
  }
});

// User registration endpoint
app.post('/api/users', async (req, res) => {
  try {
    console.log('Registration request body:', req.body);
    const { name, email, phone, type, route, area, address, password } = req.body;
    
    if (!email) {
      console.log('Email is missing');
      return res.status(400).json({ error: 'Email is required' });
    }
    
    if (!password) {
      console.log('Password is missing');
      return res.status(400).json({ error: 'Password is required' });
    }
    
    const connection = await pool.getConnection();
    
    // Check if email already exists
    const [existing] = await connection.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (existing.length > 0) {
      connection.release();
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    // Insert new user
    const [result] = await connection.query(
      'INSERT INTO users (username, email, password, phone, type, route, area, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [email, email, password, phone || '', type || 'resident', route || '', area || '', address || '']
    );
    
    connection.release();
    res.json({ success: true, id: result.insertId, message: 'User registered successfully' });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: error.message });
  }
});

// User login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password, type } = req.body;
    
    console.log('Login attempt:', { email, password, type });
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }
    
    const connection = await pool.getConnection();
    const [users] = await connection.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    connection.release();
    
    if (users.length === 0) {
      console.log('User not found:', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = users[0];
    console.log('User found:', { email, storedPassword: user.password, providedPassword: password });
    
    // Validate password
    if (user.password !== password) {
      console.log('Password mismatch');
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    res.json({ 
      success: true, 
      user: {
        id: user.id,
        name: user.username,
        email: user.email,
        type: user.type || type,
        phone: user.phone,
        route: user.route,
        area: user.area,
        address: user.address
      }
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all users (for admin)
app.get('/api/users', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [users] = await connection.query('SELECT id, username, email, type, phone, created_at FROM users');
    connection.release();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generic data endpoint (for other app data)
app.post('/api/data', async (req, res) => {
  try {
    const data = req.body;
    // Store data in application memory for now
    if (!global.appData) {
      global.appData = [];
    }
    global.appData.push(data);
    res.json({ success: true, id: data.id });
  } catch (error) {
    console.error('Error storing data:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all app data
app.get('/api/data', async (req, res) => {
  try {
    res.json(global.appData || []);
  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send Notification (POST)
app.post('/api/notifications', async (req, res) => {
  try {
    const { area, message, worker_name, route, worker_id } = req.body;
    
    if (!area || !message) {
      return res.status(400).json({ error: 'Area and message are required' });
    }
    
    const connection = await pool.getConnection();
    const [result] = await connection.query(
      'INSERT INTO notifications (area, message, worker_id, worker_name, route, status) VALUES (?, ?, ?, ?, ?, ?)',
      [area, message, worker_id || null, worker_name || '', route || '', 'sent']
    );
    connection.release();
    
    res.json({ 
      success: true, 
      id: result.insertId,
      message: 'Notification sent successfully' 
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all notifications (for admin)
app.get('/api/notifications', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [notifications] = await connection.query(
      'SELECT * FROM notifications ORDER BY created_at DESC'
    );
    connection.release();
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get notifications by area (for residents)
app.get('/api/notifications/area/:area', async (req, res) => {
  try {
    const { area } = req.params;
    const connection = await pool.getConnection();
    const [notifications] = await connection.query(
      'SELECT * FROM notifications WHERE area = ? ORDER BY created_at DESC',
      [area]
    );
    connection.release();
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications by area:', error);
    res.status(500).json({ error: error.message });
  }
});

// Submit Complaint
app.post('/api/complaints', async (req, res) => {
  try {
    const { resident_id, resident_name, email, area, address, complaint_type, message } = req.body;
    
    if (!resident_name || !email || !message) {
      return res.status(400).json({ error: 'Required fields missing' });
    }
    
    const connection = await pool.getConnection();
    const [result] = await connection.query(
      'INSERT INTO complaints (resident_id, resident_name, email, area, address, complaint_type, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [resident_id || null, resident_name, email, area || '', address || '', complaint_type || '', message, 'pending']
    );
    connection.release();
    
    res.json({ 
      success: true, 
      id: result.insertId,
      message: 'Complaint submitted successfully' 
    });
  } catch (error) {
    console.error('Error submitting complaint:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all complaints (for admin)
app.get('/api/complaints', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [complaints] = await connection.query(
      'SELECT * FROM complaints ORDER BY created_at DESC'
    );
    connection.release();
    res.json(complaints);
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get complaints by resident email
app.get('/api/complaints/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const connection = await pool.getConnection();
    const [complaints] = await connection.query(
      'SELECT * FROM complaints WHERE email = ? ORDER BY created_at DESC',
      [email]
    );
    connection.release();
    res.json(complaints);
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve static files
app.use(express.static(__dirname));

// Serve index.html for all non-API routes (SPA)
app.get('*', (req, res) => {
  // Only serve index.html for non-API paths
  if (!req.path.startsWith('/api/')) {
    res.sendFile(path.join(__dirname, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('Connected to MySQL database: smartclean');
});
