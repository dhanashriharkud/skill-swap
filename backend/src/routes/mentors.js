const express = require('express');

const { getPool } = require('../db/pool');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pool = getPool();

    const skillId = req.query.skillId ? Number(req.query.skillId) : null;
    const category = String(req.query.category || '').trim();
    const query = String(req.query.query || '').trim();
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const availableOnly = String(req.query.available || 'false') === 'true';

    const params = [];
    let where = `WHERE us.type = 'offer' `;

    if (skillId && Number.isFinite(skillId)) {
      where += `AND us.skill_id = ? `;
      params.push(skillId);
    } else if (query) {
      // Normalize search: remove dots, dashes, and spaces for better matching
      // Note: This is a simple improvement. In production, use full-text search.
      where += `AND (REPLACE(REPLACE(REPLACE(s.skill_name, '.', ''), '-', ''), ' ', '') LIKE ? OR s.skill_name LIKE ?) `;
      const normalizedQuery = query.replace(/[.\-\s]/g, '');
      params.push(`%${normalizedQuery}%`);
      params.push(`%${query}%`);
    }

    if (category) {
      where += `AND s.category = ? `;
      params.push(category);
    }

    // We compute:
    // - avg_rating: average review rating for mentor
    // - available_slots: count of unbooked mentor time slots in future
    // Reviews are linked via sessions -> reviews.
    const havingConditions = [];
    if (minRating != null && Number.isFinite(minRating)) {
      // Include mentors with no reviews (NULL) or ratings >= minRating
      havingConditions.push(`(avg_rating IS NULL OR avg_rating >= ?)`);
      params.push(minRating);
    }

    if (availableOnly) {
      havingConditions.push(`available_slots > 0`);
    }

    const having = havingConditions.length ? `HAVING ${havingConditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        ROUND(AVG(r.rating), 1) AS avg_rating,
        COUNT(r.id) AS review_count,
        (
          SELECT COUNT(*)
          FROM time_slots ts
          WHERE ts.mentor_id = u.id
            AND ts.is_booked = 0
            AND ts.end_time > NOW()
        ) AS available_slots,
        (
          SELECT GROUP_CONCAT(DISTINCT s2.skill_name ORDER BY s2.skill_name SEPARATOR ', ')
          FROM user_skills us2
          JOIN skills s2 ON s2.id = us2.skill_id
          WHERE us2.user_id = u.id AND us2.type = 'offer'
        ) AS offered_skills,
        (
          SELECT GROUP_CONCAT(DISTINCT s2.id ORDER BY s2.skill_name SEPARATOR ',')
          FROM user_skills us2
          JOIN skills s2 ON s2.id = us2.skill_id
          WHERE us2.user_id = u.id AND us2.type = 'offer'
        ) AS offered_skill_ids
      FROM users u
      JOIN user_skills us ON us.user_id = u.id
      JOIN skills s ON s.id = us.skill_id
      LEFT JOIN sessions se ON se.mentor_id = u.id
      LEFT JOIN reviews r ON r.session_id = se.id
      ${where}
      GROUP BY u.id, u.name
      ${having}
      ORDER BY avg_rating DESC, available_slots DESC
      LIMIT 24
      `,
      params
    );

    res.json({ mentors: rows });
  } catch (e) {
    res.status(500).json({ message: 'Failed to load mentors' });
  }
});

module.exports = router;

