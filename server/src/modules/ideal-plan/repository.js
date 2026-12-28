const pool = require('../../shared/db/connection');
const { putRows } = require('../../shared/db/tables');
const key = (keyPath, autoIncrement = false) => ({ keyPath, autoIncrement, indexes: [] });
const SCHEMAS = {
  HeadcountTrackerDB: { EmployeeSnapshots: key('id', true), PlanRecords: key('id', true), UploadHistory: key('id', true) },
  HeadcountTrackerVolumeDB: { VolumeRecords: key('key'), VolumeHistory: key('id', true) },
};
exports.readAll = async (table, db = pool) => (await db.query(`SELECT data FROM ${table}`)).rows.map(r => r.data);
exports.nextId = async (db, table) =>
  Number((await db.query(`SELECT COALESCE(MAX((data->>'id')::bigint), 0) + 1 AS id FROM ${table}`)).rows[0].id);
exports.save = (db, table, values, field = 'id') =>
  putRows(db, table, values.map(value => ({ key: JSON.stringify(value[field]), value })));
exports.remove = (db, table, id) => db.query(`DELETE FROM ${table} WHERE record_key = $1`, [JSON.stringify(id)]);
// One transaction; also tells the old screens that this data changed.
exports.write = async (name, work) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO databases (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
    await client.query('SELECT version FROM databases WHERE name = $1 FOR UPDATE', [name]);
    const result = await work(client);
    await client.query(`UPDATE databases SET version = version + 1, schema = CASE WHEN schema = '{}'::jsonb THEN $2::jsonb ELSE schema END WHERE name = $1`,
      [name, JSON.stringify(SCHEMAS[name])]);
    await client.query('COMMIT');
    return result;
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
};
