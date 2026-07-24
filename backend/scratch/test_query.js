const { getPool } = require('../src/db/pool');

async function test() {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users');
    console.log('Users:', rows);
    
    // Test mentors query
    const [mentors] = await pool.query(`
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
        ) AS offered_skills
      FROM users u
      JOIN user_skills us ON us.user_id = u.id
      JOIN skills s ON s.id = us.skill_id
      LEFT JOIN sessions se ON se.mentor_id = u.id
      LEFT JOIN reviews r ON r.session_id = se.id
      WHERE us.type = 'offer' 
      GROUP BY u.id, u.name
      ORDER BY avg_rating DESC, available_slots DESC
      LIMIT 24
    `);
    console.log('Mentors:', mentors);
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}
test();
