const pool = require('./connection');
// Table names (kept from the first version so no data has to move).
const TABLES = {
  'HeadcountTrackerDB/EmployeeSnapshots': 'employee_snapshots',
  'HeadcountTrackerDB/PlanRecords': 'plan_records',
  'HeadcountTrackerDB/UploadHistory': 'upload_history',
  'HeadcountTrackerUsersDB/Users': 'users',
  'HeadcountTrackerAdminAuditDB/EditHistory': 'edit_history',
  'HeadcountTrackerAdminAuditDB/DeleteHistory': 'delete_history',
  'HeadcountTrackerMastersDB/EmployeeTypeMappings': 'employee_type_mappings',
  'HeadcountTrackerVolumeDB/VolumeRecords': 'volume_records',
  'HeadcountTrackerVolumeDB/VolumeHistory': 'volume_history',
  'HeadcountTrackerMPBudgetDB/BudgetPlanRecords': 'budget_plan_records',
  'HeadcountTrackerMPBudgetDB/RecruitmentPlanRecords': 'recruitment_plan_records',
  'HeadcountTrackerMPBudgetDB/DepartmentMaster': 'department_master',
  'HeadcountTrackerMPBudgetDB/MPBudgetHistory': 'mp_budget_history',
  'HeadcountTrackerMPBudgetDB/MPBudgetUploads': 'mp_budget_uploads',
};

async function init(client = pool) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS databases (
      name text PRIMARY KEY, idb_version int NOT NULL DEFAULT 1,
      version bigint NOT NULL DEFAULT 0, schema jsonb NOT NULL DEFAULT '{}');
    CREATE TABLE IF NOT EXISTS sessions (
      token text PRIMARY KEY, emp_id text NOT NULL, expires timestamptz NOT NULL);
  `);
  for (const table of Object.values(TABLES))
    await client.query(`CREATE TABLE IF NOT EXISTS ${table} (record_key text PRIMARY KEY, data jsonb NOT NULL)`);
}

// Each field in the data gets its own column, which PostgreSQL fills from "data".
async function addColumns(client, table, values) {
  const { rows } = await client.query(
    'SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1', [table]);
  const have = new Set(rows.map(r => r.column_name));
  const wanted = [];
  for (const value of values) {
    for (const field of Object.keys(value || {})) {
      if (!field || field === 'hash' || field === 'salt' || field.includes('\0')) continue;
      let column = field === 'data' || field === 'record_key' ? `${field}_field` : field;
      while (Buffer.byteLength(column) > 63) column = column.slice(0, -1); // PostgreSQL name limit
      if (have.has(column)) continue;
      have.add(column);
      const name = '"' + column.replace(/"/g, '""') + '"';
      const text = "E'" + field.replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
      wanted.push(`ADD COLUMN ${name} text GENERATED ALWAYS AS (data->>${text}) STORED`);
    }
  }
  if (wanted.length) await client.query(`ALTER TABLE ${table} ${wanted.join(', ')}`);
}

// rows: [{ key, value }]
async function putRows(client, table, rows) {
  if (!rows.length) return;
  await addColumns(client, table, rows.map(r => r.value));
  await client.query(
    `INSERT INTO ${table} (record_key, data)
     SELECT x.key, x.value FROM jsonb_to_recordset($1::jsonb) AS x(key text, value jsonb)
     ON CONFLICT (record_key) DO UPDATE SET data = EXCLUDED.data`,
    [JSON.stringify(rows)]);
}

module.exports = { pool, init, putRows };
