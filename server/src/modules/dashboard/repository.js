const db = require('../../shared/db/connection');
const readAll = async table => (await db.query(`SELECT data FROM ${table} ORDER BY (data->>'id')::bigint`)).rows.map(r => r.data);
exports.employees = () => readAll('employee_snapshots');
exports.plans = () => readAll('plan_records');
