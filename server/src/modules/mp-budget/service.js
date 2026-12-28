const { randomUUID } = require('crypto');
const store = require('../../shared/db/store');
const rules = require('./rules');
const { fail } = rules;
const MP = 'HeadcountTrackerMPBudgetDB', MASTERS = 'HeadcountTrackerMastersDB', AUDIT = 'HeadcountTrackerAdminAuditDB';
const now = () => new Date().toISOString();
const table = section => rules.TABLES[section] || fail('Unknown plan section.');
const byKey = r => r.key;
const newest = rows => rows.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 30);
const strip = rows => rows.map(({ _rk, ...r }) => r);

exports.load = async () => ({
  departments: strip(await store.readAll('department_master')),
  mappings: (await store.readAll('employee_type_mappings')).map(rules.readMapping),
});
exports.plans = async section => strip(await store.readAll(table(section)));
exports.volumes = async () => strip(await store.readAll('volume_records'));
exports.planHistory = async section => newest((await store.readAll('mp_budget_history')).filter(r => r.section === section));

exports.savePlan = ({ section, entries }) => store.write([MP], async db => {
  const records = (entries || []).map(rules.planRow);
  if (!records.length) fail('Nothing to save.');
  await store.put(db, table(section), records, byKey);
  await store.put(db, 'mp_budget_history', records.map(record => ({ key: randomUUID(), at: now(), action: 'Manual update', section, record })), byKey);
  return { saved: records.length };
});

exports.uploadBudget = ({ month, type, entries, fileName }) => store.write([MP], async db => {
  const records = (entries || []).map(e => rules.planRow({ ...e, month, type }));
  if (!records.length) fail('No quantities found in the worksheet.');
  if (new Set(records.map(byKey)).size !== records.length) fail('Duplicate plan entry.');
  const old = new Map(strip(await store.readAll('budget_plan_records', db)).map(r => [r.key, r]));
  const at = now();
  await store.put(db, 'budget_plan_records', records, byKey);
  await store.put(db, 'mp_budget_history', records.map(r => ({ key: randomUUID(), at, section: 'budget', action: old.has(r.key) ? 'Excel revision' : 'Excel new', record: { before: old.get(r.key) || null, after: r } })), byKey);
  await store.put(db, 'mp_budget_uploads', [{ key: randomUUID(), uploadMonth: month, planType: type, fileName: String(fileName || ''), count: records.length, uploadedAt: at }], byKey);
  return { saved: records.length };
});

async function audit(db, dataType, action, before, after) {
  const name = action === 'Delete' ? 'delete_history' : 'edit_history';
  const id = await store.nextId(db, name);
  const key = after?.key || before?.key || '';
  await store.put(db, name, [{ id, at: now(), dataType, action, scope: key, count: 1, recordIds: [key], details: { before, after } }], r => r.id);
}
const auditEntries = async dataType => [...await store.readAll('edit_history'), ...await store.readAll('delete_history')].filter(r => r.dataType === dataType);

exports.saveDepartment = ({ record, editingKey }) => store.write([MP, AUDIT], async db => {
  const m = rules.department(record);
  const rows = strip(await store.readAll('department_master', db));
  const before = editingKey ? rows.find(r => r.key === editingKey) || fail('This department no longer exists.') : null;
  if (rows.some(r => r.key === m.key && r.key !== editingKey)) fail('Duplicate Dept Code + Effective Date.');
  const after = { ...(before || {}), ...m };
  if (before && before.key !== m.key) await store.remove(db, 'department_master', JSON.stringify(before.key));
  await store.put(db, 'department_master', [after], byKey);
  await audit(db, 'DepartmentMapping', before ? 'Edit' : 'New', before, after);
  return { ok: true };
});
exports.deleteDepartment = ({ key }) => store.write([MP, AUDIT], async db => {
  const rows = await store.readAll('department_master', db);
  const d = rows.find(r => r.key === key) || fail('This department no longer exists.');
  if (!rows.some(r => r.code === d.code && r.key !== key)) {
    const used = [...await store.readAll('budget_plan_records', db), ...await store.readAll('recruitment_plan_records', db)];
    if (used.some(r => r.departmentCode === d.code)) fail('Cannot delete the last record of a department that is used in a plan.');
  }
  await store.remove(db, 'department_master', d._rk);
  const { _rk, ...before } = d;
  await audit(db, 'DepartmentMapping', 'Delete', before, null);
  return { ok: true };
});
exports.departmentHistory = async () => newest([
  ...(await auditEntries('DepartmentMapping')).map(r => ({ at: r.at, text: `${r.action} | ${r.scope}` })),
  ...(await store.readAll('mp_budget_history')).filter(r => r.section === 'department').map(r => ({ at: r.at, text: `${r.action} | ${r.record?.code || r.record?.file || ''}` })),
]);

exports.saveMapping = ({ record, id }) => store.write([MASTERS, AUDIT], async db => {
  const m = rules.mapping(record);
  const rows = await store.readAll('employee_type_mappings', db);
  const before = id ? rows.find(r => r._rk === id) || fail('This mapping no longer exists.') : null;
  if (rows.some(r => r._rk !== id && r.key === m.key)) fail('Duplicate Grade + Effective Date.');
  const { _rk, ...old } = before || {};
  const after = { ...old, ...m };
  if (before) await store.remove(db, 'employee_type_mappings', _rk);
  await store.put(db, 'employee_type_mappings', [after], byKey);
  await audit(db, 'EmployeeTypeMapping', before ? 'Edit' : 'New', before ? old : null, after);
  return { ok: true };
});
exports.deleteMapping = ({ id }) => store.write([MASTERS, AUDIT], async db => {
  const found = (await store.readAll('employee_type_mappings', db)).find(r => r._rk === id) || fail('This mapping no longer exists.');
  await store.remove(db, 'employee_type_mappings', id);
  const { _rk, ...before } = found;
  await audit(db, 'EmployeeTypeMapping', 'Delete', before, null);
  return { ok: true };
});
exports.mappingHistory = async () => newest((await auditEntries('EmployeeTypeMapping')).map(r => ({ at: r.at, action: r.action, scope: r.scope })));
