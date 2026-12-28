const repo = require('./actualUploadRepository');
const { planUpload } = require('./actualUploadRules');

// Also the place to call from a future automatic (API) feed.
exports.saveSnapshot = (asOnDate, records, fileName) => repo.inTransaction(async client => {
  const plan = planUpload(await repo.history(client), await repo.employees(client), asOnDate, records, fileName);
  let id = await repo.nextId(client, 'employee_snapshots');
  const added = plan.added.map(r => ({ ...r, id: id++ }));
  await repo.save(client, 'employee_snapshots', [...plan.changed, ...added]);
  await repo.save(client, 'upload_history', [{ ...plan.history, id: await repo.nextId(client, 'upload_history') }]);
  return { saved: added.length };
});
