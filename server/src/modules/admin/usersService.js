// Users List rules (same messages as the old Admin screen). Password hashes never leave the server.
const crypto = require('crypto');
const store = require('../../shared/db/store');
const { hashPassword } = require('../../shared/auth/password');
const { menusFor } = require('../../shared/auth/menus');
const USERS = 'HeadcountTrackerUsersDB', AUDIT = 'HeadcountTrackerAdminAuditDB';
const TYPES = ['Admin', 'HR', 'PC', 'Common'], STATUS = ['Active', 'Inactive'];
const MENUS = ['dashboard', 'ideal-plan', 'mp-budget', 'relieve-recruit'];
const fail = m => { throw Object.assign(new Error(m), { status: 400 }); };
const clean = u => { if (!u) return null; const { salt, hash, _rk, ...rest } = u; return rest; };
const isAdmin = u => u.type === 'Admin' && u.status === 'Active';
const today = () => new Date().toISOString().slice(0, 10);

async function audit(db, action, before, after) {
  const table = action === 'Delete' ? 'delete_history' : 'edit_history';
  const id = await store.nextId(db, table), scope = (after || before).empId;
  await store.put(db, table, [{ id, at: new Date().toISOString(), dataType: 'User', action, scope, count: 1, recordIds: [scope], details: { before: clean(before), after: clean(after) } }], r => r.id);
}
exports.list = async () => (await store.readAll('users')).map(u => ({ ...clean(u), hasPassword: !!u.hash, menus: menusFor(u) }));
exports.history = async () => [...await store.readAll('edit_history'), ...await store.readAll('delete_history')]
  .filter(r => r.dataType === 'User').sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 50)
  .map(r => ({ at: r.at, action: r.action, scope: r.scope }));

exports.save = (form, editing) => store.write([USERS, AUDIT], async db => {
  const [empId, name, department] = [form.empId, form.name, form.department].map(v => String(v ?? '').trim());
  const password = String(form.password || '');
  if (!empId) fail('Emp. ID is required.');
  if (!name) fail('Name is required.');
  if (!TYPES.includes(form.type) || !STATUS.includes(form.status)) fail('Invalid User Type or Status.');
  const users = await store.readAll('users', db);
  const before = editing ? users.find(u => u.empId === editing) || fail('This user no longer exists.') : null;
  if (before && empId !== editing) fail('Emp. ID cannot be changed.');
  if ((!before?.hash || password) && password.length < 8) fail('Password must be at least 8 characters.');
  if (users.some(u => u.empId.toLowerCase() === empId.toLowerCase() && u.empId !== editing)) fail('This Emp. ID already exists.');
  if (before && isAdmin(before) && !(form.type === 'Admin' && form.status === 'Active') && users.filter(isAdmin).length === 1) fail('At least one active Admin is required.');
  let secret = { salt: before?.salt, hash: before?.hash };
  if (password) { const salt = crypto.randomBytes(16).toString('hex'); secret = { salt, hash: hashPassword(password, salt) }; }
  const after = {
    empId, name, department, type: form.type, status: form.status, ...secret,
    menus: MENUS.filter(m => Array.isArray(form.menus) && form.menus.includes(m)),
    created: before?.created || today(), updated: today(),
  };
  await store.put(db, 'users', [after], u => u.empId);
  await audit(db, before ? 'Edit' : 'New', before, after);
  return { ok: true };
});
exports.remove = empId => store.write([USERS, AUDIT], async db => {
  const users = await store.readAll('users', db);
  const u = users.find(x => x.empId === empId) || fail('This user no longer exists.');
  if (isAdmin(u) && users.filter(isAdmin).length === 1) fail('At least one active Admin is required, so this user cannot be deleted.');
  await store.remove(db, 'users', u._rk);
  await db.query('DELETE FROM sessions WHERE emp_id = $1', [empId]);
  await audit(db, 'Delete', u, null);
  return { ok: true };
});
