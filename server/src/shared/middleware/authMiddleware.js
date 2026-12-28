const service = require('../../modules/auth/service');
const needLogin = async (req, res, next) => {
  try {
    req.token = (/(?:^|;\s*)hc_react_session=([a-f0-9]{64})/.exec(req.headers.cookie || '') || [])[1];
    req.user = await service.userFor(req.token);
    if (!req.user) return res.status(401).json({ error: 'Please log in again.' });
    next();
  } catch (e) { next(e); }
};
const needMenu = menu => [needLogin, (req, res, next) =>
  req.user.menus.includes(menu) ? next() : res.status(403).json({ error: 'No access.' })];
const needAdmin = [needLogin, (req, res, next) =>
  req.user.type === 'Admin' ? next() : res.status(403).json({ error: 'Admin only.' })];
module.exports = { needLogin, needMenu, needAdmin };
