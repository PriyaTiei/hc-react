const router = require('express').Router();
const store = require('../../shared/db/store');
const rules = require('./rules');
const { needMenu } = require('../../shared/middleware/authMiddleware');
// Read-only screen: each request reads what it needs and calculates.
const employees = async () => (await store.readAll('employee_snapshots')).sort((a, b) => a.id - b.id);
const route = (path, work) => router.get(path, needMenu('relieve-recruit'), async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await work(Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, String(v)])))); }
  catch (e) { next(e); }
});
route('/meta', async () => rules.meta(await employees(), await store.readAll('plan_records'), await store.readAll('budget_plan_records'), await store.readAll('volume_records')));
route('/relieving', async q => rules.relieving(await employees(), await store.readAll('recruitment_plan_records'), await store.readAll('department_master'), q));
// The old screen listed budget lines in key order.
const inKeyOrder = rows => rows.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
route('/volume-budget', async q => rules.volumeBudget(inKeyOrder(await store.readAll('volume_records')), inKeyOrder(await store.readAll('budget_plan_records')), q));
module.exports = router;
