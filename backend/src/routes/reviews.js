const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
  const pool = getPool();
  const userId = req.user.id;
  const { sessionId, rating, comment } = req.body || {};

  const sId = Number(sessionId);
  const rt = Number(rating);
  const commentText = typeof comment === 'string' ? comment.slice(0, 2000) : '';

  if (!Number.isFinite(sId)) return res.status(400).json({ message: 'Invalid sessionId' });
  if (![1, 2, 3, 4, 5].includes(rt)) return res.status(400).json({ message: 'rating must be 1-5' });

  try {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [rows] = await conn.query(
        `
        SELECT id, learner_id, status
        FROM sessions
        WHERE id = ?
        FOR UPDATE
        `,
        [sId]
      );
      const s = rows[0];
      if (!s) return res.status(404).json({ message: 'Session not found' });
      if (Number(s.learner_id) !== userId) return res.status(403).json({ message: 'Only learner can review' });
      if (s.status !== 'completed') return res.status(400).json({ message: 'Session must be completed to review' });

      const [existing] = await conn.query(
        `SELECT id FROM reviews WHERE session_id = ? LIMIT 1`,
        [sId]
      );
      if (existing[0]) return res.status(409).json({ message: 'Review already submitted' });

      await conn.query(
        `
        INSERT INTO reviews (session_id, rating, comment)
        VALUES (?, ?, ?)
        `,
        [sId, rt, commentText]
      );

      await conn.commit();

      return res.json({ ok: true });
    } catch (e) {
      try {
        await conn.rollback();
      } catch (_) {}
      throw e;
    } finally {
      conn.release();
    }
  } catch (e) {
    return res.status(500).json({ message: 'Failed to submit review' });
  }
});

module.exports = router;

