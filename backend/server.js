const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'resume-architect-secret-key-12345';
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'database.db');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Initialize Database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', DB_PATH);
    initializeTables();
  }
});

function initializeTables() {
  db.serialize(() => {
    // Create Users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT,
        name TEXT,
        provider TEXT DEFAULT 'email',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Resumes table
    db.run(`
      CREATE TABLE IF NOT EXISTS resumes (
        user_id INTEGER UNIQUE NOT NULL,
        data_json TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Database tables initialized successfully.');
  });
}

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Helper: database runs wrapped in promises
const dbGet = (query, params) => new Promise((resolve, reject) => {
  db.get(query, params, (err, row) => err ? reject(err) : resolve(row));
});

const dbRun = (query, params) => new Promise((resolve, reject) => {
  db.run(query, params, function(err) {
    if (err) reject(err);
    else resolve({ id: this.lastID, changes: this.changes });
  });
});

// --- API Endpoints ---

// 1. Register with Email/Password
app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'All fields (email, password, name) are required' });
  }

  try {
    const existingUser = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await dbRun(
      'INSERT INTO users (email, password_hash, name, provider) VALUES (?, ?, ?, ?)',
      [email.toLowerCase(), passwordHash, name, 'email']
    );

    const token = jwt.sign({ id: result.id, email: email.toLowerCase() }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: { id: result.id, email: email.toLowerCase(), name, provider: 'email' }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

// 2. Login with Email/Password
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    if (user.provider !== 'email') {
      return res.status(400).json({ error: `This account was registered using ${user.provider}. Please log in using that method.` });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, provider: 'email' }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// 3. Google OAuth Login/Registration (Simulation endpoint)
app.post('/api/auth/google', async (req, res) => {
  const { email, name, googleId } = req.body;

  if (!email || !name) {
    return res.status(400).json({ error: 'Email and Name are required for Google login' });
  }

  try {
    // Check if user already exists
    let user = await dbGet('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);

    if (!user) {
      // Create user if not exists
      const result = await dbRun(
        'INSERT INTO users (email, password_hash, name, provider) VALUES (?, NULL, ?, ?)',
        [email.toLowerCase(), name, 'google']
      );
      user = { id: result.id, email: email.toLowerCase(), name, provider: 'google' };
    } else if (user.provider !== 'google') {
      // User registered with email, link google or block depending on policy
      // To be user friendly: update provider to google or allow both.
      // Let's allow login but update provider or simply proceed since email is verified by google
      await dbRun('UPDATE users SET provider = ? WHERE id = ?', ['google', user.id]);
      user.provider = 'google';
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({
      message: 'Google login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, provider: 'google' }
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ error: 'Internal server error during Google authentication' });
  }
});

// 4. Get Resume Data
app.get('/api/resume', authenticateToken, async (req, res) => {
  try {
    const resume = await dbGet('SELECT * FROM resumes WHERE user_id = ?', [req.user.id]);
    if (!resume) {
      return res.status(404).json({ message: 'No resume found for this user' });
    }
    res.status(200).json(JSON.parse(resume.data_json));
  } catch (error) {
    console.error('Fetch resume error:', error);
    res.status(500).json({ error: 'Internal server error fetching resume data' });
  }
});

// 5. Save Resume Data
app.post('/api/resume', authenticateToken, async (req, res) => {
  const resumeData = req.body;

  if (!resumeData) {
    return res.status(400).json({ error: 'Resume data is required' });
  }

  try {
    const dataJson = JSON.stringify(resumeData);
    
    // Insert or update resume details
    await dbRun(`
      INSERT INTO resumes (user_id, data_json, updated_at) 
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = CURRENT_TIMESTAMP
    `, [req.user.id, dataJson]);

    res.status(200).json({ message: 'Resume saved successfully' });
  } catch (error) {
    console.error('Save resume error:', error);
    res.status(500).json({ error: 'Internal server error saving resume data' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
