const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/:sessionId/messages', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const sessionId = Number(req.params.sessionId);
    if (!Number.isFinite(sessionId)) return res.status(400).json({ message: 'Invalid sessionId' });

    const limit = Number(req.query.limit || 50);

    const [sessionRows] = await pool.query(
      `
      SELECT id, mentor_id, learner_id
      FROM sessions
      WHERE id = ?
      `,
      [sessionId]
    );
    const s = sessionRows[0];
    if (!s) return res.status(404).json({ message: 'Session not found' });
    if (Number(s.mentor_id) !== userId && Number(s.learner_id) !== userId) return res.status(403).json({ message: 'Forbidden' });

    const [rows] = await pool.query(
      `
      SELECT id, sender_id, receiver_id, message, created_at
      FROM chat_messages
      WHERE session_id = ?
      ORDER BY created_at ASC
      LIMIT ?
      `,
      [sessionId, limit]
    );

    return res.json({ messages: rows });
  } catch (e) {
    return res.status(500).json({ message: 'Failed to load messages' });
  }
});

module.exports = router;

