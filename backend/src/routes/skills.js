const express = require('express');

const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

async function upsertSkill(pool, { skill_name, category }) {
  const skillName = String(skill_name || '').trim();
  const cat = String(category || '').trim();
  if (!skillName || !cat) return null;

  await pool.query(
    `
    INSERT INTO skills (skill_name, category)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE skill_name = VALUES(skill_name)
    `,
    [skillName, cat]
  );

  const [rows] = await pool.query(
    `
    SELECT id, skill_name, category
    FROM skills
    WHERE skill_name = ? AND category = ?
    LIMIT 1
    `,
    [skillName, cat]
  );

  return rows[0] || null;
}

router.get('/me', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;

    const [userRows] = await pool.query(
      `SELECT id, name, email, credits FROM users WHERE id = ?`,
      [userId]
    );
    const user = userRows[0];
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [offersRows] = await pool.query(
      `
      SELECT s.skill_name, s.category, s.id AS skill_id
      FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ? AND us.type = 'offer'
      `,
      [userId]
    );
    const [learnsRows] = await pool.query(
      `
      SELECT s.skill_name, s.category, s.id AS skill_id
      FROM user_skills us
      JOIN skills s ON s.id = us.skill_id
      WHERE us.user_id = ? AND us.type = 'learn'
      `,
      [userId]
    );

    return res.json({
      user: { id: user.id, name: user.name, email: user.email, credits: user.credits },
      offers: offersRows.map((r) => ({ skill_id: r.skill_id, skill_name: r.skill_name, category: r.category })),
      learns: learnsRows.map((r) => ({ skill_id: r.skill_id, skill_name: r.skill_name, category: r.category })),
    });
  } catch (e) {
    return res.status(500).json({ message: 'Failed to load skills' });
  }
});

router.put('/me', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.user.id;
    const offers = Array.isArray(req.body?.offers) ? req.body.offers : [];
    const learns = Array.isArray(req.body?.learns) ? req.body.learns : [];

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(`DELETE FROM user_skills WHERE user_id = ? AND type IN ('offer','learn')`, [userId]);

      for (const item of offers) {
        const skill = await upsertSkill(conn, item);
        if (!skill) continue;
        await conn.query(
          `INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'offer')`,
          [userId, skill.id]
        );
      }

      for (const item of learns) {
        const skill = await upsertSkill(conn, item);
        if (!skill) continue;
        await conn.query(
          `INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'learn')`,
          [userId, skill.id]
        );
      }

      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ message: 'Failed to save skills' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const pool = getPool();
    const q = String(req.query.query || '').trim();
    const category = String(req.query.category || '').trim();
    const limit = Number(req.query.limit || 12);

    let where = 'WHERE 1=1';
    const params = [];
    if (q) {
      where += ' AND skill_name LIKE ?';
      params.push(`%${q}%`);
    }
    if (category) {
      where += ' AND category = ?';
      params.push(category);
    }

    const [rows] = await pool.query(
      `
      SELECT id, skill_name, category
      FROM skills
      ${where}
      ORDER BY skill_name ASC
      LIMIT ?
      `,
      [...params, limit]
    );

    return res.json({ skills: rows });
  } catch (e) {
    return res.status(500).json({ message: 'Skill search failed' });
  }
});

module.exports = router;

