import { useEffect, useState } from 'react';
import { useFilters } from '../../components/filters.jsx';
import UserForm, { MENUS } from './UserForm.jsx';
import { getUsers, getUserHistory, saveUser, deleteUser } from './usersService.js';

const BLANK = '(Blank)';
const cell = v => String(v ?? '').trim() === '' ? BLANK : String(v);
const TEXT = [['empId', 'ID No'], ['name', 'Name'], ['department', 'Department']];

export default function UsersList() {
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('Loading users...');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null); // { user }
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setUsers(await getUsers()); setMessage(''); } catch (e) { setMessage('Could not open users database: ' + e.message); }
  }
  useEffect(() => { load(); }, []);
  const sorted = [...users].sort((a, b) => a.empId.localeCompare(b.empId, undefined, { numeric: true }));
  const f = useFilters(sorted, [...TEXT, ['status', 'Status']].map(([key, label]) => ({ key, label, get: u => cell(u[key]) })));
  const chosen = users.find(u => u.empId === selected);

  // A tick in the list is saved at once (and recorded in History).
  async function tick(u, menu) {
    const isAdmin = u.type === 'Admin';
    if (menu === 'admin' && !window.confirm((isAdmin ? 'Remove Admin rights from ' : 'Give Admin rights (all menus and data changes) to ') + u.name + '?')) return;
    const type = menu === 'admin' ? (isAdmin ? 'Common' : 'Admin') : u.type;
    const menus = menu === 'admin' ? u.menus : u.menus.includes(menu) ? u.menus.filter(m => m !== menu) : [...u.menus, menu];
    setBusy(true);
    try { await saveUser({ empId: u.empId, name: u.name, department: u.department, status: u.status, password: '', type, menus }, u.empId); await load(); }
    catch (e) { window.alert(e.message); }
    setBusy(false);
  }
  async function remove() {
    if (!chosen || !window.confirm('Permanently delete user ' + chosen.empId + ' (' + chosen.name + ')?')) return;
    try { await deleteUser(chosen.empId); setSelected(null); await load(); } catch (e) { window.alert(e.message); }
  }
  async function showHistory() {
    try { setHistory(await getUserHistory()); } catch (e) { window.alert('History error: ' + e.message); }
  }
  const heading = ([key, label]) => <th key={key}><span className="thwrap"><span>{label}</span>{f.button(key)}</span></th>;
  return (
    <section className="panel">
      <div className="user-toolbar">
        <div className="muted">{message || `${users.length} users · ${users.filter(u => u.status === 'Active').length} active · ${users.filter(u => u.type === 'Admin' && u.status === 'Active').length} active Admin`}</div>
        <div className="user-actions">
          <button className="btn" type="button" onClick={() => { setSelected(null); setForm({ user: null }); }}>+ New User</button>
          <button className="btn secondary" type="button" disabled={!chosen} onClick={() => setForm({ user: chosen })}>Edit</button>
          <button className="btn danger" type="button" disabled={!chosen} onClick={remove}>Delete</button>
          <button className="btn secondary" type="button" onClick={showHistory}>History</button>
        </div>
      </div>
      <div className="tablewrap users-wrap" onScroll={f.close}>
        <table id="usersTable">
          <thead><tr><th>Select</th>{TEXT.map(heading)}{MENUS.map(([id, label]) => <th key={id} className="tick">{label}</th>)}<th className="tick">Admin</th>{heading(['status', 'Status'])}</tr></thead>
          <tbody>
            {f.visible.map(u => <tr key={u.empId}>
              <td><input type="checkbox" aria-label={'Select ' + u.empId} checked={selected === u.empId} onChange={e => setSelected(e.target.checked ? u.empId : null)} /></td>
              {TEXT.map(([k]) => <td key={k}>{u[k]}</td>)}
              {MENUS.map(([id, label]) => <td key={id} className="tick"><input type="checkbox" aria-label={label + ' for ' + u.empId} disabled={busy || u.type === 'Admin'}
                checked={u.type === 'Admin' || u.menus.includes(id)} onChange={() => tick(u, id)} /></td>)}
              <td className="tick"><input type="checkbox" aria-label={'Admin for ' + u.empId} disabled={busy} checked={u.type === 'Admin'} onChange={() => tick(u, 'admin')} /></td>
              <td><span className={'ustatus ' + u.status.toLowerCase()}>{u.status}</span></td>
            </tr>)}
            {!f.visible.length && <tr><td colSpan="10" className="muted">{users.length ? 'No matching users. Change or clear a column filter (▾ in the header).' : 'No users yet. Click + New User.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="muted">Ticks save at once. Admin = all menus and data changes.</p>
      {f.popup}
      {form && <UserForm user={form.user} onClose={() => setForm(null)} onSaved={async () => { setForm(null); setSelected(null); await load(); }} />}
      {history && <div className="modalwrap" id="userHistWrap" onClick={e => { if (e.target === e.currentTarget) setHistory(null); }}>
        <div className="modal">
          <h3>User Change History</h3>
          <div className="tablewrap"><table><thead><tr><th>When</th><th>Action</th><th>ID No</th></tr></thead><tbody>
            {history.map((r, i) => <tr key={i}><td>{new Date(r.at).toLocaleString()}</td><td>{r.action}</td><td>{r.scope}</td></tr>)}
            {!history.length && <tr><td colSpan="3" className="muted">No user changes recorded yet.</td></tr>}
          </tbody></table></div>
          <div className="modalactions"><button type="button" className="btn secondary" onClick={() => setHistory(null)}>Close</button></div>
        </div>
      </div>}
    </section>
  );
}
