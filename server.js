// server.js
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcrypt');
const bodyParser =require ("body-parser")

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // serve static files (index_mod.html etc.)

// Create mysql pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'shelfcloud',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Register
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Missing fields' });
  }
  try {
    const [exists] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [username, email, hashed]);
    return res.json({ message: 'ok', userId: result.insertId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Missing fields' });
  try {
    const [rows] = await pool.query('SELECT id, username, password_hash FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(400).json({ message: 'Invalid credentials' });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
    return res.json({ userId: user.id, username: user.username });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Save download
app.post('/api/download', async (req, res) => {
  const { userId, book } = req.body || {};
  if (!userId || !book) return res.status(400).json({ message: 'Missing user or book' });
  try {
    const sql = `INSERT INTO downloads (user_id, google_id, title, authors_json, cover, infoLink, publishedDate, accessInfo_json, saved_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`;
    const authorsJson = JSON.stringify(book.authors || []);
    const accessInfoJson = JSON.stringify(book.accessInfo || {});
    await pool.query(sql, [userId, book.googleId || null, book.title || '', authorsJson, book.cover || '', book.infoLink || '', book.publishedDate || '', accessInfoJson]);
    return res.json({ message: 'ok' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Get downloads for user
app.get('/api/downloads/:userId', async (req, res) => {
  const userId = req.params.userId;
  try {
    const [rows] = await pool.query('SELECT id, google_id, title, authors_json, cover, infoLink, publishedDate, saved_at FROM downloads WHERE user_id = ? ORDER BY saved_at DESC', [userId]);
    const downloads = rows.map(r => ({
      id: r.id,
      googleId: r.google_id,
      title: r.title,
      authors: JSON.parse(r.authors_json || '[]'),
      cover: r.cover,
      infoLink: r.infoLink,
      publishedDate: r.publishedDate,
      saved_at: r.saved_at
    }));
    return res.json({ downloads });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(Server started on port ${PORT}));