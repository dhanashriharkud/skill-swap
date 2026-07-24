const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { sendBookingNotification, sendLearnerBookingConfirmation, sendEmailToAdmin, sendAdminBookingAlert } = require('../utils/emailService');

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
  console.log('[backend] Booking Request Body:', req.body);
  const pool = getPool();
  const learnerId = req.user.id;
  const { mentorId, skillId, timeslotId } = req.body || {};

  const CREDIT_COST = process.env.CREDIT_COST ? Number(process.env.CREDIT_COST) : 5;

  if (!mentorId || !skillId || !timeslotId) {
    return res.status(400).json({ message: 'mentorId, skillId, timeslotId are required' });
  }

  const mId = Number(mentorId);
  const sId = Number(skillId);
  const tId = Number(timeslotId);
  if (![mId, sId, tId].every((n) => Number.isFinite(n))) return res.status(400).json({ message: 'Invalid ids' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the slot row to prevent double booking.
    const [slotRows] = await conn.query(
      `
      SELECT id, mentor_id, start_time, end_time, is_booked
      FROM time_slots
      WHERE id = ? AND mentor_id = ?
      FOR UPDATE
      `,
      [tId, mId]
    );

    const slot = slotRows[0];
    if (!slot) return res.status(404).json({ message: 'Time slot not found' });
    if (Number(slot.is_booked) === 1) return res.status(409).json({ message: 'Time slot already booked' });

    // Verify mentor offers this skill.
    const [offerRows] = await conn.query(
      `
      SELECT 1
      FROM user_skills
      WHERE user_id = ? AND type = 'offer' AND skill_id = ?
      LIMIT 1
      `,
      [mId, sId]
    );
    if (!offerRows[0]) return res.status(400).json({ message: 'Mentor does not offer this skill' });

    // Ensure learner has enough credits.
    const [creditRows] = await conn.query(
      `
      SELECT id, credits
      FROM users
      WHERE id = ?
      FOR UPDATE
      `,
      [learnerId]
    );
    const learner = creditRows[0];
    if (!learner) return res.status(404).json({ message: 'Learner not found' });
    if (Number(learner.credits) < CREDIT_COST) return res.status(400).json({ message: 'Not enough credits' });

    // Deduct credits.
    await conn.query(
      `
      UPDATE users
      SET credits = credits - ?
      WHERE id = ?
      `,
      [CREDIT_COST, learnerId]
    );

    await conn.query(
      `
      INSERT INTO transactions (user_id, credits, type, reason)
      VALUES (?, ?, 'spent', ?)
      `,
      [learnerId, CREDIT_COST, `Booked session (skill_id=${sId})`]
    );

    // Mark slot booked.
    await conn.query(`UPDATE time_slots SET is_booked = 1 WHERE id = ?`, [tId]);

    // Create session record.
    const [sessionResult] = await conn.query(
      `
      INSERT INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status)
      VALUES (?, ?, ?, ?, ?, 'scheduled')
      `,
      [mId, learnerId, sId, slot.start_time, slot.end_time]
    );

    const sessionId = sessionResult.insertId;

    await conn.commit();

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
        m.email AS mentor_email,
        l.email AS learner_email,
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

    // Emit socket event for real-time session update
    const io = req.app.get('io');
    if (io && sessionRows[0]) {
      const session = sessionRows[0];
      // Notify both mentor and learner that a new session has been created
      io.to(`user:${session.mentor_id}`).emit('session:new', { session });
      io.to(`user:${learnerId}`).emit('session:new', { session });
    }

    // Send email notifications
    if (sessionRows[0]) {
      const session = sessionRows[0];
      
      try {
        // 1. Send email to mentor (also CCs admin)
        await sendBookingNotification(
          session.mentor_email,
          session.learner_name,
          session.skill_name,
          session.start_time,
          session.end_time
        ).catch(err => console.error('[backend] Mentor email error:', err.message));

        // 2. Send email to learner (also CCs admin)
        await sendLearnerBookingConfirmation(
          session.learner_email,
          session.mentor_name,
          session.skill_name,
          session.start_time,
          session.end_time
        ).catch(err => console.error('[backend] Learner email error:', err.message));

        // 3. Direct Admin Notification
        await sendAdminBookingAlert(session)
          .catch(err => console.error('[backend] Admin direct email error:', err.message));

        console.log('[backend] All booking notifications processed for session:', session.id);
      } catch (err) {
        console.error('[backend] Notification loop failed:', err.message);
      }
    }

    return res.json({
      creditCost: CREDIT_COST,
      session: sessionRows[0],
    });
  } catch (e) {
    try {
      await conn.rollback();
    } catch (_) {}
    return res.status(500).json({ message: 'Booking failed: ' + e.message });
  } finally {
    conn.release();
  }
});

module.exports = router;

