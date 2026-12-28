const db = require('../../shared/db/connection');
exports.findUser = async empId =>
  (await db.query('SELECT data FROM users WHERE record_key = $1', [JSON.stringify(empId)])).rows[0]?.data;
exports.findSession = async token =>
  (await db.query('SELECT emp_id FROM sessions WHERE token = $1 AND expires > now()', [token])).rows[0]?.emp_id;
exports.addSession = (token, empId) =>
  db.query("INSERT INTO sessions VALUES ($1, $2, now() + interval '10 hours')", [token, empId]);
exports.removeSession = token => db.query('DELETE FROM sessions WHERE token = $1', [token]);
