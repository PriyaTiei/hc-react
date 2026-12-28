const service = require('./service');
const handle = work => async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store').json(await work(req.query)); }
  catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); next(e); }
};
for (const name of ['meta', 'overview', 'monthly', 'report']) exports[name] = handle(service[name]);
