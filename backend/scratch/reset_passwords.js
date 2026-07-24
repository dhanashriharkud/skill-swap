const bcrypt = require('bcrypt');
const { getPool } = require('../src/db/pool');

async function run() {
  const pool = getPool();
  const pass = 'Password#123';
  const hash = await bcrypt.hash(pass, 10);
  console.log('Hashed password:', hash);
  
  const [res] = await pool.query('UPDATE users SET password_hash = ?', [hash]);
  console.log('Update result:', res);
  
  const [users] = await pool.query('SELECT email FROM users');
  console.log('All users:', users.map(u => u.email));
  
  process.exit(0);
}
run();
