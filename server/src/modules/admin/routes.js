const router = require('express').Router();
const users = require('./usersService');
const { needAdmin } = require('../../shared/middleware/authMiddleware');
const handle = work => async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await work(req.body || {})); }
  catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); next(e); }
};
router.get('/users', needAdmin, handle(() => users.list()));
router.get('/users/history', needAdmin, handle(() => users.history()));
router.post('/users/save', needAdmin, handle(b => users.save(b.user || {}, b.editing || null)));
router.post('/users/delete', needAdmin, handle(b => users.remove(String(b.empId || ''))));
const data = require('./dataService');
router.get('/data/history/:type', needAdmin, async (req, res, next) => { try { res.json(await data.history(req.params.type)); } catch (e) { next(e); } });
router.get('/data/:kind', needAdmin, async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await data.records(req.params.kind)); }
  catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); next(e); }
});
router.post('/data/update', needAdmin, handle(b => data.update(b)));
router.post('/data/delete', needAdmin, handle(b => data.remove(b)));
router.post('/actual-upload', needAdmin, require('./actualUploadController').save);
module.exports = router;
