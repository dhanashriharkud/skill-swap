const { getPool } = require('../src/db/pool');

async function run() {
  try {
    const pool = getPool();
    const [users] = await pool.query('SELECT * FROM users ORDER BY id DESC LIMIT 5');
    console.log('Recent users:', users.map(u => ({ id: u.id, name: u.name, email: u.email })));
    
    // Get Alice and a skill
    const [mentor] = await pool.query(`SELECT id FROM users WHERE email='alice@mentor.dev' LIMIT 1`);
    const [skill] = await pool.query(`SELECT id FROM skills LIMIT 1`);
    
    if (!mentor[0] || !skill[0]) {
      console.log('Alice or skill missing!');
      process.exit(1);
    }
    
    for (const u of users) {
      if (u.email === 'alice@mentor.dev') continue;
      
      // Check if session exists
      const [existing] = await pool.query('SELECT id FROM sessions WHERE learner_id = ?', [u.id]);
      if (existing.length === 0) {
        console.log(`Creating session for user ${u.name} (${u.email})`);
        const [sessionRes] = await pool.query(
          `INSERT INTO sessions (mentor_id, learner_id, skill_id, start_time, end_time, status) VALUES (?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 1 HOUR), 'scheduled')`,
          [mentor[0].id, u.id, skill[0].id]
        );
        const sessionId = sessionRes.insertId;
        await pool.query(
          `INSERT INTO chat_messages (session_id, sender_id, receiver_id, message) VALUES (?, ?, ?, ?)`,
          [sessionId, mentor[0].id, u.id, "Hi there! Let's start the session when you're ready."]
        );
        console.log(`Session ${sessionId} created.`);
      } else {
        console.log(`User ${u.name} already has sessions.`);
      }
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}
run();
