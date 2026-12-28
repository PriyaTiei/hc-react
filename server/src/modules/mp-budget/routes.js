const router = require('express').Router();
const service = require('./service');
const { needMenu, needAdmin } = require('../../shared/middleware/authMiddleware');
// Rule errors (status 400) go back to the screen with their message.
const handle = work => async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await work(req)); }
  catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); next(e); }
};
const view = needMenu('mp-budget');
router.get('/load', view, handle(() => service.load()));
router.get('/plans/:section', view, handle(r => service.plans(r.params.section)));
router.get('/plans/:section/history', view, handle(r => service.planHistory(r.params.section)));
router.get('/volumes', view, handle(() => service.volumes()));
router.get('/departments/history', view, handle(() => service.departmentHistory()));
router.get('/mappings/history', view, handle(() => service.mappingHistory()));
for (const [path, name] of [['/plans/save', 'savePlan'], ['/plans/upload', 'uploadBudget'], ['/departments/save', 'saveDepartment'],
  ['/departments/delete', 'deleteDepartment'], ['/mappings/save', 'saveMapping'], ['/mappings/delete', 'deleteMapping']])
  router.post(path, needAdmin, handle(r => service[name](r.body || {})));
module.exports = router;
