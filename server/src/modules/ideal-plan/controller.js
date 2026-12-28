const service = require('./service');
// Rule errors (status 400) go back to the screen with their message.
const handle = work => async (req, res, next) => {
  try { res.json(await work(req.body || {})); }
  catch (e) { if (e.status === 400) return res.status(400).json({ error: e.message }); next(e); }
};
exports.plans = handle(() => service.plans());
exports.planHistory = handle(() => service.planHistory());
exports.uploadPlans = handle(b => service.uploadPlans(b.plans, String(b.fileName || '')));
exports.savePlan = handle(b => service.savePlan(b.row, b.editingKey || null));
exports.deletePlans = handle(b => service.deletePlans(b.key, !!b.allDate));
exports.volumes = handle(() => service.volumes());
exports.volumeHistory = handle(() => service.volumeHistory());
exports.saveVolumes = handle(b => service.saveVolumes(b.records, b.editingKey || null, b.mode === 'upload' ? 'upload' : 'manual', String(b.fileName || '')));
exports.deleteVolume = handle(b => service.deleteVolume(b.key));
