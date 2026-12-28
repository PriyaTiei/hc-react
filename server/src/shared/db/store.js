// Shared helpers for the JSON tables: one transaction, and tell old screens the data changed.
const pool = require('./connection');
const { putRows } = require('./tables');
const stores = (names, keyPath, autoIncrement) => Object.fromEntries(names.map(n => [n, { keyPath, autoIncrement, indexes: [] }]));
const SCHEMAS = {
  HeadcountTrackerDB: stores(['EmployeeSnapshots', 'PlanRecords', 'UploadHistory'], 'id', true),
  HeadcountTrackerUsersDB: stores(['Users'], 'empId', false),
  HeadcountTrackerMPBudgetDB: stores(['BudgetPlanRecords', 'RecruitmentPlanRecords', 'DepartmentMaster', 'MPBudgetHistory', 'MPBudgetUploads'], 'key', false),
  HeadcountTrackerMastersDB: stores(['EmployeeTypeMappings'], 'key', false),
  HeadcountTrackerAdminAuditDB: stores(['EditHistory', 'DeleteHistory'], 'id', true),
};
exports.readAll = async (table, db = pool) => (await db.query(`SELECT record_key, data FROM ${table}`)).rows.map(r => ({ ...r.data, _rk: r.record_key }));
exports.put = (db, table, values, keyOf) => putRows(db, table, values.map(({ _rk, ...value }) => ({ key: JSON.stringify(keyOf(value)), value })));
exports.remove = (db, table, recordKey) => db.query(`DELETE FROM ${table} WHERE record_key = $1`, [recordKey]);
exports.nextId = async (db, table) => Number((await db.query(`SELECT COALESCE(MAX((data->>'id')::bigint), 0) + 1 AS id FROM ${table}`)).rows[0].id);
exports.write = async (names, work) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const name of [...names].sort()) {
      await client.query('INSERT INTO databases (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
      await client.query(`UPDATE databases SET version = version + 1, schema = CASE WHEN schema = '{}'::jsonb THEN $2::jsonb ELSE schema END WHERE name = $1`, [name, JSON.stringify(SCHEMAS[name])]);
    }
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
};
