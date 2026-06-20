const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const ACCESS_EXPIRES = '15m';
const REFRESH_EXPIRES = '30d';

// Register (creates user, pairs robot if provided)
const register = async (req, res) => {
  try {
    const { email, password, robot_id, fcm_push_token = null } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    // Check existing
    const exists = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [email]);
    if (exists.rows[0]) return res.status(409).json({ error: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const insertText = `INSERT INTO users (email, password_hash, fcm_push_token) VALUES ($1, $2, $3) RETURNING id`;
    const result = await db.query(insertText, [email, hashed, fcm_push_token]);
    const userId = result.rows[0].id;

    if (robot_id) {
      // Check if robot is already claimed by another user
      const existingRobot = await db.query('SELECT user_id FROM robots WHERE robot_id = $1 LIMIT 1', [robot_id]);
      if (existingRobot.rows[0] && existingRobot.rows[0].user_id !== userId) {
        return res.status(409).json({ error: 'Robot already claimed by another account' });
      }

      await db.query(`INSERT INTO robots (robot_id, user_id) VALUES ($1, $2) ON CONFLICT (robot_id) DO UPDATE SET user_id = EXCLUDED.user_id`, [robot_id, userId]);
    }

    const refreshToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES });
    const accessToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES });

    // Store refresh token
    await db.query('UPDATE users SET refresh_token = $1 WHERE id = $2', [refreshToken, userId]);

    return res.status(201).json({ token: accessToken, refreshToken, user_id: userId, robot_id: robot_id || null });
  } catch (err) {
    console.error('register error', err);
    return res.status(500).json({ error: err.message });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

    const q = await db.query('SELECT id, password_hash FROM users WHERE email = $1 LIMIT 1', [email]);
    if (!q.rows[0]) return res.status(401).json({ error: 'Invalid credentials' });

    const { id: userId, password_hash } = q.rows[0];
    const ok = await bcrypt.compare(password, password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const robotResult = await db.query('SELECT robot_id FROM robots WHERE user_id = $1 ORDER BY robot_id LIMIT 1', [userId]);
    const robotId = robotResult.rows[0] ? robotResult.rows[0].robot_id : null;

    const refreshToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: REFRESH_EXPIRES });
    const accessToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES });

    // Store refresh token
    await db.query('UPDATE users SET refresh_token = $1 WHERE id = $2', [refreshToken, userId]);

    return res.status(200).json({ token: accessToken, refreshToken, user_id: userId, robot_id: robotId });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ error: err.message });
  }
};

// Refresh access token
const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'refreshToken is required' });

    // verify token
    let payload;
    try {
      payload = jwt.verify(refreshToken, JWT_SECRET);
    } catch (e) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const q = await db.query('SELECT refresh_token FROM users WHERE id = $1 LIMIT 1', [payload.userId]);
    if (!q.rows[0] || q.rows[0].refresh_token !== refreshToken) {
      return res.status(401).json({ error: 'Refresh token mismatch' });
    }

    const accessToken = jwt.sign({ userId: payload.userId }, JWT_SECRET, { expiresIn: ACCESS_EXPIRES });
    return res.status(200).json({ token: accessToken });
  } catch (err) {
    console.error('refresh error', err);
    return res.status(500).json({ error: err.message });
  }
};

// Logout (revoke refresh token)
const logout = async (req, res) => {
  try {
    const userId = req.userId; // Now comes from auth middleware
    if (!userId) return res.status(400).json({ error: 'userId required' });
    await db.query('UPDATE users SET refresh_token = NULL WHERE id = $1', [userId]);
    return res.status(200).json({ message: 'Logged out' });
  } catch (err) {
    console.error('logout error', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { register, login, refresh, logout };
