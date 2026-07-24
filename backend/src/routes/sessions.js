const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/me', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;

    const [rows] = await pool.query(
      `
      SELECT
        se.id,
        se.mentor_id,
        se.learner_id,
        se.skill_id,
        se.start_time,
        se.end_time,
        se.status,
        m.name AS mentor_name,
        l.name AS learner_name,
        sk.skill_name,
        sk.category
      FROM sessions se
      JOIN users m ON m.id = se.mentor_id
      JOIN users l ON l.id = se.learner_id
      JOIN skills sk ON sk.id = se.skill_id
      WHERE se.mentor_id = ? OR se.learner_id = ?
      ORDER BY se.start_time DESC
      `,
      [userId, userId]
    );

    return res.json({ sessions: rows });
  } catch (e) {
    return res.status(500).json({ message: 'Failed to load sessions' });
  }
});

router.post('/:id/complete', requireAuth, async (req, res) => {
  const pool = getPool();
  const userId = req.user.id;
  const sessionId = Number(req.params.id);

  if (!Number.isFinite(sessionId)) return res.status(400).json({ message: 'Invalid session id' });

  const CREDIT_EARNED = process.env.CREDIT_EARNED ? Number(process.env.CREDIT_EARNED) : (process.env.CREDIT_COST ? Number(process.env.CREDIT_COST) : 5);

  try {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [rows] = await conn.query(
        `
        SELECT id, mentor_id, learner_id, status, end_time
        FROM sessions
        WHERE id = ?
        FOR UPDATE
        `,
        [sessionId]
      );
      const s = rows[0];
      if (!s) return res.status(404).json({ message: 'Session not found' });
      if (Number(s.status) !== 0 && s.status !== 'scheduled') {
        // status is enum string, keep check minimal
      }
      if (s.status !== 'scheduled') return res.status(409).json({ message: 'Session cannot be completed' });
      if (Number(s.mentor_id) !== userId) return res.status(403).json({ message: 'Only mentor can complete' });

      // Time check removed for demo flexibility — in production, uncomment:
      // const now = new Date();
      // const endTime = new Date(s.end_time);
      // if (now.getTime() < endTime.getTime()) {
      //   return res.status(400).json({ message: 'Session not finished yet' });
      // }

      await conn.query(`UPDATE sessions SET status = 'completed' WHERE id = ?`, [sessionId]);

      await conn.query(
        `
        UPDATE users
        SET credits = credits + ?
        WHERE id = ?
        `,
        [CREDIT_EARNED, userId]
      );

      await conn.query(
        `
        INSERT INTO transactions (user_id, credits, type, reason)
        VALUES (?, ?, 'earned', ?)
        `,
        [userId, CREDIT_EARNED, `Completed session (session_id=${sessionId})`]
      );

      await conn.commit();
    } catch (e) {
      try {
        await conn.rollback();
      } catch (_) {}
      throw e;
    } finally {
      conn.release();
    }

    const [sessionRows] = await pool.query(
      `
      SELECT
        se.id,
        se.mentor_id,
        se.learner_id,
        se.skill_id,
        se.start_time,
        se.end_time,
        se.status,
        m.name AS mentor_name,
        l.name AS learner_name,
        sk.skill_name,
        sk.category
      FROM sessions se
      JOIN users m ON m.id = se.mentor_id
      JOIN users l ON l.id = se.learner_id
      JOIN skills sk ON sk.id = se.skill_id
      WHERE se.id = ?
      `,
      [sessionId]
    );

    return res.json({ session: sessionRows[0] });
  } catch (e) {
    return res.status(500).json({ message: 'Failed to complete session' });
  }
});

module.exports = router;

