const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { getPool } = require('../db/pool');
const { requireAuth, getCookieName } = require('../middleware/auth');

const router = express.Router();

function getCookieOptions() {
  const maxAgeMs = process.env.JWT_COOKIE_MAX_AGE_MS ? Number(process.env.JWT_COOKIE_MAX_AGE_MS) : 7 * 24 * 60 * 60 * 1000;
  const secure = process.env.COOKIE_SECURE === 'true';
  const sameSite = process.env.COOKIE_SAMESITE || 'lax';

  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: maxAgeMs,
    path: '/',
  };
}

router.post('/register', async (req, res) => {
  try {
    const pool = getPool();
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Name, email, phone, and password are required' });
    }
    
    const phoneRegex = /^\+?[0-9]{10,15}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ message: 'Please enter a valid phone number (10-15 digits)' });
    }

    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (!/[A-Z]/.test(password)) return res.status(400).json({ message: 'Password must contain at least one uppercase letter' });
    if (!/[0-9]/.test(password)) return res.status(400).json({ message: 'Password must contain at least one number' });
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return res.status(400).json({ message: 'Password must contain at least one special character' });

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `
      INSERT INTO users (name, email, phone, password_hash, credits)
      VALUES (?, ?, ?, ?, ?)
      `,
      [name.trim(), email.trim().toLowerCase(), phone.trim(), passwordHash, Number(process.env.DEFAULT_CREDITS || 10)]
    );

    const userId = result.insertId;
    
    // Auto-create a demo session so new users can test chat instantly
    try {
      const [mentor] = await pool.query(`SELECT id FROM users WHERE email='alice@mentor.dev' LIMIT 1`);
      const [skill] = await pool.query(`SELECT id FROM skills LIMIT 1`);
      if (mentor[0] && skill[0]) {
        const [sessionRes] = await pool.query(
          `INSERT INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status) VALUES (?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 1 HOUR), 'scheduled')`,
          [mentor[0].id, userId, skill[0].id]
        );
        const sessionId = sessionRes.insertId;
        await pool.query(
          `INSERT INTO chat_messages (session_id, sender_id, receiver_id, message) VALUES (?, ?, ?, ?)`,
          [sessionId, mentor[0].id, userId, "Hi there! Welcome to SkillSwap. Let me know when you're ready to start our session!"]
        );
      }
    } catch (demoErr) {
      console.error('Failed to create demo session:', demoErr);
    }

    const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie(getCookieName(), token, getCookieOptions());

    return res.json({
      user: { id: userId, name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), credits: Number(process.env.DEFAULT_CREDITS || 10) },
    });
  } catch (err) {
    console.error('[auth/register] failed:', err);
    if (String(err?.code).startsWith('ER_DUP_ENTRY')) {
      return res.status(409).json({ message: 'Email already exists' });
    }
    return res.status(500).json({ message: err?.message || 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const pool = getPool();
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

    const [rows] = await pool.query(
      `
      SELECT id, name, email, password_hash, credits
      FROM users
      WHERE email = ?
      `,
      [email.trim().toLowerCase()]
    );

    const user = rows[0];
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie(getCookieName(), token, getCookieOptions());

    return res.json({
      user: { id: user.id, name: user.name, email: user.email, credits: user.credits },
    });
  } catch (err) {
    console.error('[auth/login] failed:', err);
    return res.status(500).json({ message: err?.message || 'Login failed' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;

    const [rows] = await pool.query(
      `
      SELECT id, name, email, phone, credits
      FROM users
      WHERE id = ?
      `,
      [userId]
    );

    const user = rows[0];
    if (!user) return res.status(404).json({ message: 'User not found' });

    return res.json({
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, credits: user.credits },
    });
  } catch (err) {
    console.error('[auth/me] failed:', err);
    return res.status(500).json({ message: err?.message || 'Failed to get user' });
  }
});

router.post('/logout', (req, res) => {
  try {
    res.clearCookie(getCookieName(), { path: '/' });
    return res.json({ ok: true });
  } catch (err) {
    console.error('[auth/logout] failed:', err);
    return res.status(500).json({ message: err?.message || 'Logout failed' });
  }
});

router.post('/topup', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const amount = 50; // Add 50 credits per top-up

    await pool.query(
      `UPDATE users SET credits = credits + ? WHERE id = ?`,
      [amount, userId]
    );

    await pool.query(
      `INSERT INTO transactions (user_id, credits, type, reason) VALUES (?, ?, 'earned', ?)`,
      [userId, amount, 'Demo Top-up']
    );

    const [rows] = await pool.query(
      `SELECT id, name, email, credits FROM users WHERE id = ?`,
      [userId]
    );

    return res.json({ user: rows[0], message: `Successfully added ${amount} credits!` });
  } catch (err) {
    console.error('[auth/topup] failed:', err);
    return res.status(500).json({ message: 'Top-up failed' });
  }
});

module.exports = router;

