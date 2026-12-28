const repo = require('./repository');
const { fail, planKey, checkPlan, rowToPlans, volumeRecord } = require('./rules');
const PLAN_DB = 'HeadcountTrackerDB', VOL_DB = 'HeadcountTrackerVolumeDB';
const now = () => new Date().toISOString();
const newestFirst = rows => rows.sort((a, b) => a.id - b.id).reverse();
const addHistory = async (db, table, entries) => {
  let id = await repo.nextId(db, table);
  await repo.save(db, table, entries.map(e => ({ ...e, id: id++ })));
};
const addPlans = async (db, plans) => {
  let id = await repo.nextId(db, 'plan_records');
  await repo.save(db, 'plan_records', plans.map(p => ({ ...p, id: p.id ?? id++ })));
};

exports.plans = () => repo.readAll('plan_records');
exports.planHistory = async () => newestFirst((await repo.readAll('upload_history')).filter(r => r.type === 'Plan' || r.type === 'Plan Master'));

exports.uploadPlans = (plans, fileName) => repo.write(PLAN_DB, async db => {
  if (!Array.isArray(plans) || !plans.length) fail('No Plan records found.');
  const full = p => planKey(p) + p.employeeType;
  const taken = new Set((await repo.readAll('plan_records', db)).map(full));
  for (const p of plans) {
    checkPlan(p);
    if (taken.has(full(p))) fail('Upload rejected: one or more Plan records already exist for the same Effective Date, Department, Plan Type and Employee Type, or the transaction failed. No records saved.');
    taken.add(full(p));
  }
  await addPlans(db, plans.map(({ id, ...p }) => p));
  await addHistory(db, 'upload_history', [{ type: 'Plan', fileName, recordCount: plans.length, uploadedAt: now() }]);
  return { saved: plans.length };
});

exports.savePlan = (row, editingKey) => repo.write(PLAN_DB, async db => {
  const plans = rowToPlans(row || {}), newKey = planKey(plans[0]);
  const all = await repo.readAll('plan_records', db);
  if (newKey !== editingKey && all.some(p => planKey(p) === newKey)) fail('A plan already exists for this Effective Date, Department and Plan Type.');
  const old = editingKey ? all.filter(p => planKey(p) === editingKey) : [];
  if (editingKey && !old.length) fail('This plan no longer exists. Reload the page.');
  await addPlans(db, plans.map(p => ({ ...p, id: old.find(o => o.employeeType === p.employeeType)?.id })));
  const action = editingKey ? 'Edit' : 'New';
  await addHistory(db, 'upload_history', [{ type: 'Plan Master', action, detail: newKey, uploadedAt: now(), fileName: 'Manual ' + action, recordCount: 0 }]);
  return { key: newKey };
});

exports.deletePlans = (selectedKey, allDate) => repo.write(PLAN_DB, async db => {
  const all = await repo.readAll('plan_records', db);
  const selected = all.find(p => planKey(p) === selectedKey);
  if (!selected) fail('This plan no longer exists. Reload the page.');
  const targets = all.filter(p => allDate ? p.effectiveDate === selected.effectiveDate : planKey(p) === selectedKey);
  for (const p of targets) await repo.remove(db, 'plan_records', p.id);
  const action = allDate ? 'Delete Effective Date' : 'Delete';
  const detail = allDate ? 'ALL ' + new Set(targets.map(planKey)).size + ' plans dated ' + selected.effectiveDate : 'the selected plan for ' + selected.department;
  await addHistory(db, 'upload_history', [{ type: 'Plan Master', action, detail, uploadedAt: now(), fileName: 'Manual ' + action, recordCount: 0 }]);
  return { ok: true };
});

exports.volumes = () => repo.readAll('volume_records');
exports.volumeHistory = async () => newestFirst(await repo.readAll('volume_history'));

// mode: 'manual' (one record, editingKey optional) or 'upload' (replaces matching records)
exports.saveVolumes = (records, editingKey, mode, fileName) => repo.write(VOL_DB, async db => {
  if (!Array.isArray(records) || !records.length) fail('No Volume records found.');
  const batch = records.map(volumeRecord);
  if (new Set(batch.map(r => r.key)).size !== batch.length) fail('Duplicate Volume rows.');
  const old = new Map((await repo.readAll('volume_records', db)).map(r => [r.key, r]));
  const history = [];
  if (mode === 'manual') {
    const [r] = batch;
    if (old.has(r.key) && r.key !== editingKey) fail('This Update Month + Division + Type + UOM already exists. Edit the existing record.');
    if (editingKey && editingKey !== r.key) {
      await repo.remove(db, 'volume_records', editingKey);
      history.push({ at: now(), action: 'Delete', key: editingKey, before: old.get(editingKey) || null, after: null, fileName: 'Manual' });
    }
  }
  const action = mode === 'upload' ? 'Excel Upload' : editingKey ? 'Edit' : 'New';
  for (const r of batch) history.push({ at: now(), action: old.has(r.key) ? 'Revision' : action, key: r.key, before: old.get(r.key) || null, after: r, fileName: mode === 'upload' ? fileName : 'Manual' });
  await repo.save(db, 'volume_records', batch, 'key');
  await addHistory(db, 'volume_history', history);
  return { saved: batch.length, key: batch[0].key };
});

exports.deleteVolume = selectedKey => repo.write(VOL_DB, async db => {
  const before = (await repo.readAll('volume_records', db)).find(r => r.key === selectedKey);
  if (!before) fail('This record no longer exists. Reload the page.');
  await repo.remove(db, 'volume_records', selectedKey);
  await addHistory(db, 'volume_history', [{ at: now(), action: 'Delete', key: selectedKey, before, after: null, fileName: 'Manual' }]);
  return { ok: true };
});
