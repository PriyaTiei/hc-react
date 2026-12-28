const service = require('./service');
exports.login = async (req, res, next) => {
  try {
    const r = await service.login(req.ip, String(req.body.userId || '').trim(), String(req.body.password || ''));
    if (r.error) return res.status(r.status).json({ error: r.error });
    res.cookie('hc_react_session', r.token, { httpOnly: true, sameSite: 'strict', maxAge: 36000000 });
    res.json(r.user);
  } catch (e) { next(e); }
};
exports.logout = async (req, res, next) => {
  try { await service.logout(req.token); res.clearCookie('hc_react_session'); res.json({ ok: true }); } catch (e) { next(e); }
};
exports.me = (req, res) => res.json(req.user);
