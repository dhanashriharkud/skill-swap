const path = require('path');
const bcrypt = require('bcrypt');
const { loadEnv } = require('./utils/loadEnv');
const { getPool } = require('./db/pool');

async function getOrCreateUser(pool, { name, email, phone, password, credits = 10 }) {
  const [existing] = await pool.query('SELECT id, name, email, phone, credits FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  if (existing[0]) return existing[0];

  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    `INSERT INTO users (name, email, phone, password_hash, credits) VALUES (?, ?, ?, ?, ?)`,
    [name.trim(), email.trim().toLowerCase(), phone.trim(), hash, credits]
  );
  return { id: result.insertId, name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), credits };
}

async function getOrCreateSkill(pool, { skill_name, category }) {
  const name = String(skill_name || '').trim();
  const cat = String(category || '').trim();
  if (!name || !cat) throw new Error('Invalid skill entry');

  const [existing] = await pool.query(
    'SELECT id, skill_name, category FROM skills WHERE skill_name = ? AND category = ? LIMIT 1',
    [name, cat]
  );
  if (existing[0]) return existing[0];

  const [result] = await pool.query(
    'INSERT INTO skills (skill_name, category) VALUES (?, ?)',
    [name, cat]
  );
  return { id: result.insertId, skill_name: name, category: cat };
}

async function addSkillToUser(pool, userId, skillId, type) {
  await pool.query(
    'INSERT IGNORE INTO user_skills (user_id, skill_id, type) VALUES (?, ?, ?)',
    [userId, skillId, type]
  );
}

async function addTimeSlot(pool, mentorId, startTime, endTime) {
  const [existing] = await pool.query(
    `SELECT id FROM time_slots WHERE mentor_id = ? AND start_time = ? AND end_time = ? LIMIT 1`,
    [mentorId, startTime, endTime]
  );
  if (existing[0]) return existing[0];

  const [result] = await pool.query(
    `INSERT INTO time_slots (mentor_id, start_time, end_time, is_booked) VALUES (?, ?, ?, 0)`,
    [mentorId, startTime, endTime]
  );
  return { id: result.insertId, mentor_id: mentorId, start_time: startTime, end_time: endTime };
}

async function createDemoSession(pool, mentorId, learnerId, skillId, startTime, endTime) {
  const [existing] = await pool.query(
    `SELECT id FROM sessions WHERE mentor_id = ? AND learner_id = ? AND skill_id = ? LIMIT 1`,
    [mentorId, learnerId, skillId]
  );
  if (existing[0]) return existing[0];

  const [slotRow] = await pool.query(
    `SELECT id, start_time, end_time FROM time_slots WHERE mentor_id = ? AND is_booked = 0 AND end_time > NOW() ORDER BY start_time ASC LIMIT 1`,
    [mentorId]
  );

  let slotId = null;
  if (slotRow[0]) {
    slotId = slotRow[0].id;
    startTime = slotRow[0].start_time;
    endTime = slotRow[0].end_time;
    await pool.query(`UPDATE time_slots SET is_booked = 1 WHERE id = ?`, [slotId]);
  }

  const [result] = await pool.query(
    `INSERT INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, 'scheduled')`,
    [mentorId, learnerId, skillId, startTime, endTime]
  );

  await pool.query(
    `INSERT INTO chat_messages (session_id, sender_id, receiver_id, message) VALUES (?, ?, ?, ?)`,
    [result.insertId, learnerId, mentorId, 'Hi there, I am ready to learn this skill today.']
  );

  await pool.query(
    `INSERT INTO chat_messages (session_id, sender_id, receiver_id, message) VALUES (?, ?, ?, ?)`,
    [result.insertId, mentorId, learnerId, 'Great! I have time to guide you and answer your questions.']
  );

  return { id: result.insertId };
}

async function seedDemoData(pool) {
  console.log('Seeding demo users and mentor data...');

  const mentorAlice = await getOrCreateUser(pool, {
    name: 'Alice Mentor',
    email: 'alice@mentor.dev',
    phone: '+15551230001',
    password: 'Mentor@123',
    credits: 30,
  });

  const mentorBob = await getOrCreateUser(pool, {
    name: 'Bob Mentor',
    email: 'bob@mentor.dev',
    phone: '+15551230002',
    password: 'Mentor@123',
    credits: 30,
  });

  const learnerCharlie = await getOrCreateUser(pool, {
    name: 'Charlie Learner',
    email: 'charlie@learner.dev',
    phone: '+15551230003',
    password: 'Learner@123',
    credits: 30,
  });

  const reactSkill = await getOrCreateSkill(pool, { skill_name: 'React', category: 'Frontend' });
  const nodeSkill = await getOrCreateSkill(pool, { skill_name: 'Node.js', category: 'Backend' });
  const mysqlSkill = await getOrCreateSkill(pool, { skill_name: 'MySQL', category: 'Database' });
  const jsSkill = await getOrCreateSkill(pool, { skill_name: 'JavaScript', category: 'Frontend' });

  await addSkillToUser(pool, mentorAlice.id, reactSkill.id, 'offer');
  await addSkillToUser(pool, mentorAlice.id, nodeSkill.id, 'offer');
  await addSkillToUser(pool, mentorAlice.id, jsSkill.id, 'offer');

  await addSkillToUser(pool, mentorBob.id, mysqlSkill.id, 'offer');
  await addSkillToUser(pool, mentorBob.id, jsSkill.id, 'offer');

  await addSkillToUser(pool, learnerCharlie.id, reactSkill.id, 'learn');
  await addSkillToUser(pool, learnerCharlie.id, mysqlSkill.id, 'learn');

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfter = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  function toMysqlDatetime(date) {
    return date.toISOString().slice(0, 19).replace('T', ' ');
  }

  function makeSlotDate(baseDate, hours, minutes = 0) {
    const date = new Date(baseDate);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  const slot1 = await addTimeSlot(pool, mentorAlice.id, toMysqlDatetime(makeSlotDate(tomorrow, 10)), toMysqlDatetime(makeSlotDate(tomorrow, 11)));
  const slot2 = await addTimeSlot(pool, mentorAlice.id, toMysqlDatetime(makeSlotDate(tomorrow, 14)), toMysqlDatetime(makeSlotDate(tomorrow, 15)));
  const slot3 = await addTimeSlot(pool, mentorBob.id, toMysqlDatetime(makeSlotDate(dayAfter, 9)), toMysqlDatetime(makeSlotDate(dayAfter, 10)));

  const [sessionCount] = await pool.query('SELECT COUNT(*) as count FROM sessions');
  if (!sessionCount[0] || Number(sessionCount[0].count) === 0) {
    await createDemoSession(pool, mentorAlice.id, learnerCharlie.id, reactSkill.id, slot1.start_time, slot1.end_time);
  }

  console.log('Demo data seeded successfully.');
}

if (require.main === module) {
  loadEnv(path.join(__dirname, '..', '.env'));
  (async () => {
    try {
      const pool = getPool();
      await seedDemoData(pool);
      console.log('Seed script completed.');
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDemoData };
