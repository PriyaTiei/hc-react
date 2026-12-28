// npm run create-admin -- ID "Name" "Password"   (also resets the password of an existing ID)
const crypto = require('crypto');
const { pool, init, putRows } = require('../src/shared/db/tables');
const { hashPassword } = require('../src/shared/auth/password');

(async () => {
  const [empId, name, password] = process.argv.slice(2);
  if (!empId || !name || !password || password.length < 8) throw Error('Use: npm run create-admin -- ID "Name" "Password (8+ characters)"');
  await init();
  const old = (await pool.query('SELECT data FROM users WHERE record_key = $1', [JSON.stringify(empId)])).rows[0]?.data || {};
  const salt = crypto.randomBytes(16).toString('hex'), day = new Date().toISOString().slice(0, 10);
  const user = { created: day, department: '', ...old, empId, name, type: 'Admin', status: 'Active', salt, hash: hashPassword(password, salt), updated: day };
  await putRows(pool, 'users', [{ key: JSON.stringify(empId), value: user }]);
  console.log('Admin ready:', empId);
})().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => pool.end());
