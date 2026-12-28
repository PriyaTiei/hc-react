// Same rules and messages as the old database.js and upload screen. No database code here.
const REQUIRED = ['EmpID', 'EmpName', 'Designation', 'Department', 'DeptID'];
const text = v => String(v ?? '').trim();
const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };

function checkRequest(asOnDate, records) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOnDate) || Number.isNaN(Date.parse(asOnDate + 'T00:00:00Z')) ||
      new Date(asOnDate + 'T00:00:00Z').toISOString().slice(0, 10) !== asOnDate) fail('Invalid As-On Date.');
  if (!Array.isArray(records) || !records.length) fail('No employee records to save.');
  const ids = new Set();
  records.forEach((r, i) => {
    for (const k of REQUIRED) if (!text(r?.[k])) fail('Row ' + (i + 2) + ': ' + k + ' is blank.');
    if (ids.has(text(r.EmpID))) fail('Duplicate EmpID: ' + text(r.EmpID));
    ids.add(text(r.EmpID));
  });
  return ids;
}

// history = all upload_history rows, existing = all employee rows. Returns what must be written.
function planUpload(history, existing, asOnDate, records, fileName, now = new Date()) {
  const ids = checkRequest(asOnDate, records);
  const uploads = history.filter(x => x.type === 'Employee');
  const dates = uploads.map(x => x.asOnDate).filter(Boolean).sort();
  const latest = dates.length ? dates[dates.length - 1] : null;
  if (dates.includes(asOnDate)) fail('Employee data already exists for ' + asOnDate);
  if (latest && asOnDate <= latest) fail('Older As-On Date rejected. Latest snapshot: ' + latest);

  const changed = new Map(); // id -> updated old row
  let previous = latest ? existing.filter(x => text(x.asOnDate) === latest) : [];
  if (latest && !previous.length) { // old undated upload: repair only when unambiguous
    const undated = existing.filter(x => !text(x.asOnDate));
    const latestHistory = uploads.filter(x => x.asOnDate === latest);
    const expected = Number(latestHistory[0]?.recordCount);
    if (!(uploads.length === 1 && latestHistory.length === 1 && Number.isSafeInteger(expected) &&
          expected > 0 && existing.length === expected && undated.length === expected)) {
      const stored = [...new Set(existing.map(x => text(x.asOnDate) || '(missing)'))].join(', ');
      fail('Snapshot mismatch: UploadHistory latest=' + latest + '; EmployeeSnapshots dates=' +
        (stored || '(none)') + '; records=' + existing.length +
        '. No data changed. Correct the mismatched historical data before uploading.');
    }
    previous = undated.map(e => ({ ...e, asOnDate: latest }));
    previous.forEach(e => changed.set(e.id, e));
  }

  const alreadyLeft = new Set(existing.filter(x => x.ActualLeavingDate).map(x => text(x.EmpID)));
  const day = new Date(asOnDate + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - 1);
  const leavingDate = day.toISOString().slice(0, 10);
  let leftCount = 0;
  for (const e of previous) {
    const id = text(e.EmpID);
    if (!ids.has(id) && !alreadyLeft.has(id)) {
      changed.set(e.id, { ...e, ActualLeavingDate: leavingDate });
      alreadyLeft.add(id);
      leftCount++;
    }
  }
  return {
    changed: [...changed.values()],
    added: records.map(({ id, ...fields }) => ({ ...fields, asOnDate, ActualLeavingDate: '' })),
    history: { type: 'Employee', asOnDate, fileName, recordCount: records.length, leftCount, uploadedAt: now.toISOString() },
  };
}
module.exports = { planUpload };
