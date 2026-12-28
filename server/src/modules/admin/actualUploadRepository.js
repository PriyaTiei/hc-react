const pool = require('../../shared/db/connection');
const { putRows } = require('../../shared/db/tables');
const DB = 'HeadcountTrackerDB';
const store = () => ({ keyPath: 'id', autoIncrement: true, indexes: [] });

// Runs "work" in one transaction: everything is saved, or nothing.
exports.inTransaction = async work => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO databases (name) VALUES ($1) ON CONFLICT DO NOTHING', [DB]);
    await client.query('SELECT version FROM databases WHERE name = $1 FOR UPDATE', [DB]); // one writer at a time
    const result = await work(client);
    // tells the old screens that the data changed
    await client.query(
      `UPDATE databases SET version = version + 1,
         schema = CASE WHEN schema = '{}'::jsonb THEN $2::jsonb ELSE schema END WHERE name = $1`,
      [DB, JSON.stringify({ EmployeeSnapshots: store(), PlanRecords: store(), UploadHistory: store() })]);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
};
const readAll = async (client, table) => (await client.query(`SELECT data FROM ${table}`)).rows.map(r => r.data);
exports.history = client => readAll(client, 'upload_history');
exports.employees = client => readAll(client, 'employee_snapshots');
exports.nextId = async (client, table) =>
  Number((await client.query(`SELECT COALESCE(MAX((data->>'id')::bigint), 0) + 1 AS id FROM ${table}`)).rows[0].id);
exports.save = (client, table, values) =>
  putRows(client, table, values.map(value => ({ key: JSON.stringify(value.id), value })));
