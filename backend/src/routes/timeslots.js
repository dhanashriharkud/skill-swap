const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { sendSlotCreationNotification } = require('../utils/emailService');

const router = express.Router();

function toMySqlDate(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  // MySQL DATETIME accepts ISO-like string; toISOString has 'Z' but we want local-ish. We'll use ISO slice.
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

router.post('/', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const { start_time, end_time } = req.body || {};
    const start = toMySqlDate(start_time);
    const end = toMySqlDate(end_time);
    if (!start || !end) return res.status(400).json({ message: 'Invalid start_time/end_time' });

    const startMs = new Date(start.replace(' ', 'T') + 'Z').getTime();
    const endMs = new Date(end.replace(' ', 'T') + 'Z').getTime();
    if (endMs <= startMs) return res.status(400).json({ message: 'end_time must be after start_time' });

    const mentorId = req.user.id;
    const [result] = await pool.query(
      `
      INSERT INTO time_slots (mentor_id, start_time, end_time, is_booked)
      VALUES (?, ?, ?, 0)
      `,
      [mentorId, start, end]
    );

    const slotId = result.insertId;
    const [rows] = await pool.query(
      `SELECT ts.id, ts.mentor_id, ts.start_time, ts.end_time, ts.is_booked, u.email, u.name as mentor_name 
       FROM time_slots ts
       JOIN users u ON u.id = ts.mentor_id
       WHERE ts.id = ?`,
      [slotId]
    );

    const slot = rows[0];
    if (slot && slot.email) {
      // Async send to not block response
      sendSlotCreationNotification(slot.email, slot.mentor_name, slot.start_time, slot.end_time).catch(console.error);
    }

    res.json({ slot: rows[0] });
  } catch (e) {
    res.status(500).json({ message: 'Failed to create time slot' });
  }
});

router.get('/mentor/:mentorId', async (req, res) => {
  try {
    const pool = getPool();
    const mentorId = Number(req.params.mentorId);
    if (!Number.isFinite(mentorId)) return res.status(400).json({ message: 'Invalid mentorId' });

    const limit = Number(req.query.limit || 30);
    const from = req.query.from ? toMySqlDate(req.query.from) : null;
    const to = req.query.to ? toMySqlDate(req.query.to) : null;

    let where = `WHERE mentor_id = ? AND is_booked = 0 AND end_time > NOW()`;
    const params = [mentorId];

    if (from) {
      where += ` AND start_time >= ?`;
      params.push(from);
    }
    if (to) {
      where += ` AND end_time <= ?`;
      params.push(to);
    }

    const [rows] = await pool.query(
      `
      SELECT id, start_time, end_time, is_booked
      FROM time_slots
      ${where}
      ORDER BY start_time ASC
      LIMIT ?
      `,
      [...params, limit]
    );

    res.json({ slots: rows });
  } catch (e) {
    res.status(500).json({ message: 'Failed to load time slots' });
  }
});

module.exports = router;

