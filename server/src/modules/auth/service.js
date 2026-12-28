const repo = require('./repository');
const { hashPassword, sha, newToken } = require('../../shared/auth/password');
const { menusFor } = require('../../shared/auth/menus');
const failures = new Map();
const view = u => ({ empId: u.empId, name: u.name, type: u.type, menus: menusFor(u) });
exports.userFor = async token => {
  if (!token) return null;
  const empId = await repo.findSession(sha(token));
  const u = empId && await repo.findUser(empId);
  return u && u.status === 'Active' ? view(u) : null;
};
exports.login = async (ip, empId, password) => {
  const key = ip + empId;
  const f = failures.get(key) || { count: 0, until: 0 };
  if (f.until > Date.now()) return { status: 429, error: 'Too many attempts. Wait 5 minutes.' };
  const u = await repo.findUser(empId);
  if (!u || u.status !== 'Active' || !u.salt || hashPassword(password, u.salt) !== u.hash) {
    if (++f.count >= 5) { f.until = Date.now() + 300000; f.count = 0; }
    failures.set(key, f);
    return { status: 401, error: 'Invalid User ID or Password.' };
  }
  failures.delete(key);
  const token = newToken();
  await repo.addSession(sha(token), u.empId);
  return { token, user: view(u) };
};
exports.logout = token => token && repo.removeSession(sha(token));
