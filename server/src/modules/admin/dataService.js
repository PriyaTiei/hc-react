// Data Management rules (edit and delete Plan and Actual records), as in the old Admin screen.
const store = require('../../shared/db/store');
const DB = 'HeadcountTrackerDB', AUDIT = 'HeadcountTrackerAdminAuditDB';
const KINDS = {
  plan: { table: 'plan_records', date: 'effectiveDate', name: 'Plan' },
  actual: { table: 'employee_snapshots', date: 'asOnDate', name: 'Actual' },
};
const fail = m => { throw Object.assign(new Error(m), { status: 400 }); };
const kindOf = k => KINDS[k] || fail('Unknown data type.');
const text = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const strip = ({ _rk, ...r }) => r;
const read = async (table, db) => (await store.readAll(table, db)).map(strip);

// The new value keeps the type of the old one (number, true/false, ...).
function parse(v, old) {
  if (typeof old === 'number') { if (!v.trim() || !Number.isFinite(Number(v))) fail('Enter a valid number.'); return Number(v); }
  if (typeof old === 'boolean') { if (!['true', 'false'].includes(v.trim().toLowerCase())) fail('Use true or false.'); return v.trim().toLowerCase() === 'true'; }
  if (old && typeof old === 'object') { try { return JSON.parse(v); } catch { fail('Enter valid JSON.'); } }
  return v;
}
async function log(db, table, entry) {
  const id = await store.nextId(db, table);
  await store.put(db, table, [{ id, at: new Date().toISOString(), ...entry }], r => r.id);
}

exports.records = async kind => (await read(kindOf(kind).table)).sort((a, b) => a.id - b.id);
exports.history = async type => {
  const rows = await read(type === 'DeleteHistory' ? 'delete_history' : 'edit_history');
  return rows.sort((a, b) => text(b.at).localeCompare(text(a.at))).slice(0, 100);
};

// fields = { columnName: newText }. single = true when edited in the pop-up.
exports.update = ({ kind, ids, fields, single }) => store.write([DB, AUDIT], async db => {
  const k = kindOf(kind);
  const names = Object.keys(fields || {});
  if (!names.length) fail('Choose an editable field.');
  if (names.some(n => n === 'id' || n === k.date)) fail('Record ID and date are locked.');
  const wanted = new Set(ids);
  const rows = (await read(k.table, db)).filter(r => wanted.has(r.id));
  if (!rows.length) fail('Select records first.');
  const details = [];
  const updated = rows.map(before => {
    const after = { ...before };
    for (const name of names) {
      const value = parse(String(fields[name]), before[name]);
      if (single && JSON.stringify(value) === JSON.stringify(before[name])) continue;
      after[name] = value;
      details.push(single ? { id: before.id, field: name, oldValue: before[name] ?? null, newValue: value } : { id: before.id, field: name, from: before[name] ?? null, to: value });
    }
    return after;
  });
  if (!details.length) return { updated: 0 };
  await store.put(db, k.table, updated, r => r.id);
  await log(db, 'edit_history', { dataType: k.name, action: 'Update', scope: single ? 'Single record' : 'Selected records', count: rows.length, recordIds: rows.map(r => r.id), details });
  return { updated: rows.length };
});

exports.remove = ({ kind, ids, date }) => store.write([DB, AUDIT], async db => {
  const k = kindOf(kind);
  const records = await read(k.table, db);
  const wanted = new Set(ids);
  const rows = date ? records.filter(r => text(r[k.date]) === date) : records.filter(r => wanted.has(r.id));
  if (!rows.length) fail('No matching records to delete.');
  const gone = new Set(rows.map(r => r.id));
  const left = new Set(records.filter(r => !gone.has(r.id)).map(r => text(r[k.date])));
  const clearedDates = [...new Set(rows.map(r => text(r[k.date])))].filter(d => d && !left.has(d));
  // Upload history of a date goes away only when no record of that date is left.
  const uploads = await store.readAll('upload_history', db);
  const removed = uploads.filter(h => k.name === 'Actual'
    ? h.type === 'Employee' && clearedDates.includes(text(h.asOnDate))
    : h.type === 'Plan' && clearedDates.some(d => [h.effectiveDate, h.planEffectiveDate, h.asOnDate].some(v => text(v) === d)));
  await db.query(`DELETE FROM ${k.table} WHERE record_key = ANY($1)`, [rows.map(r => JSON.stringify(r.id))]);
  for (const h of removed) await store.remove(db, 'upload_history', h._rk);
  await log(db, 'delete_history', {
    dataType: k.name, action: 'Delete', scope: date ? 'Entire date ' + date : 'Selected records', count: rows.length, recordIds: rows.map(r => r.id),
    details: { deletedRecords: rows, removedUploadHistory: removed.map(strip), clearedDates },
  });
  return { deleted: rows.length, historyRemoved: removed.length };
});
