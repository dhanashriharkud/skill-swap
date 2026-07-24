const { getPool } = require('./src/db/pool');
const { loadEnv } = require('./src/utils/loadEnv');
const path = require('path');
const bcrypt = require('bcrypt');

loadEnv(path.join(__dirname, '.env'));

async function seed() {
  const pool = getPool();
  
  console.log('--- Seeding More Mentors and Skills ---');

  const mentors = [
    { name: 'Dhanashri Harkud', email: 'dhanshreeharkud@gmail.com', skills: ['Web Development', 'React', 'CSS'], category: 'Frontend' },
    { name: 'John Doe', email: 'john@mentor.dev', skills: ['Python', 'Machine Learning', 'Data Science'], category: 'Backend' },
    { name: 'Jane Smith', email: 'jane@mentor.dev', skills: ['UI/UX Design', 'Figma', 'Tailwind'], category: 'Design' },
    { name: 'Mike Ross', email: 'mike@mentor.dev', skills: ['Law', 'Negotiation', 'Public Speaking'], category: 'Business' }
  ];

  const saltRounds = 10;
  const password = 'password123';
  const hash = await bcrypt.hash(password, saltRounds);

  for (const m of mentors) {
    try {
      // Check if user exists
      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [m.email]);
      let userId;
      
      if (existing.length > 0) {
        userId = existing[0].id;
        console.log(`User ${m.name} already exists (ID: ${userId})`);
      } else {
        const [result] = await pool.query(
          'INSERT INTO users (name, email, phone, password_hash, credits) VALUES (?, ?, ?, ?, ?)',
          [m.name, m.email, '1234567890', hash, 50]
        );
        userId = result.insertId;
        console.log(`Created user ${m.name} (ID: ${userId})`);
      }

      // Add skills
      for (const skillName of m.skills) {
        // Ensure skill exists in global skills table
        const [skillExists] = await pool.query('SELECT id FROM skills WHERE skill_name = ?', [skillName]);
        let skillId;
        if (skillExists.length > 0) {
          skillId = skillExists[0].id;
        } else {
          const [sResult] = await pool.query('INSERT INTO skills (skill_name, category) VALUES (?, ?)', [skillName, m.category]);
          skillId = sResult.insertId;
        }

        // Link skill to user as 'offer'
        const [linkExists] = await pool.query('SELECT 1 FROM user_skills WHERE user_id = ? AND skill_id = ? AND type = "offer"', [userId, skillId]);
        if (linkExists.length === 0) {
          await pool.query('INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, "offer")', [userId, skillId]);
          console.log(`Linked skill ${skillName} to ${m.name}`);
        }
      }

      // Add time slots
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      for (let i = 0; i < 3; i++) {
        const start = new Date(tomorrow);
        start.setHours(10 + i, 0, 0, 0);
        const end = new Date(start);
        end.setHours(start.getHours() + 1);

        const mysqlStart = start.toISOString().slice(0, 19).replace('T', ' ');
        const mysqlEnd = end.toISOString().slice(0, 19).replace('T', ' ');

        await pool.query(
          'INSERT INTO time_slots (mentor_id, start_time, end_time, is_booked) VALUES (?, ?, ?, 0)',
          [userId, mysqlStart, mysqlEnd]
        );
      }
      console.log(`Added 3 slots for ${m.name}`);

    } catch (err) {
      console.error(`Error seeding ${m.name}:`, err.message);
    }
  }

  console.log('--- Seeding Complete ---');
  process.exit(0);
}

seed();
