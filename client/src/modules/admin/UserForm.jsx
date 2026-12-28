import { useState } from 'react';
import { saveUser } from './usersService.js';

export const MENUS = [['dashboard', 'Dashboard'], ['ideal-plan', 'Ideal Plan'], ['mp-budget', 'MP Budget'], ['relieve-recruit', 'Relieve vs Recruit']];

export default function UserForm({ user, onClose, onSaved }) {
  const [v, setV] = useState({ empId: user?.empId || '', name: user?.name || '', department: user?.department || '', password: '', type: user?.type || 'Common', status: user?.status || 'Active',
    menus: user ? user.menus.filter(m => m !== 'admin') : ['dashboard', 'relieve-recruit'] });
  const [note, setNote] = useState(user ? 'Leave Password blank to keep it.' : '');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const admin = v.type === 'Admin';
  const set = key => e => { const value = e.target.value; setV(x => ({ ...x, [key]: value })); };
  const toggle = id => setV(x => ({ ...x, menus: x.menus.includes(id) ? x.menus.filter(m => m !== id) : [...x.menus, id] }));
  async function save() {
    setBusy(true);
    try { await saveUser(v, user?.empId || null); await onSaved(); } catch (e) { setNote(e.message); setBusy(false); }
  }
  const input = (id, label, key, props) => <div><label htmlFor={id}>{label}</label><input id={id} autoComplete="off" value={v[key]} onChange={set(key)} {...props} /></div>;
  return (
    <div className="modalwrap" id="userModalWrap" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h3>{user ? 'Edit User' : 'New User'}</h3>
        <div className="formgrid">
          {input('uEmp', 'Emp. ID', 'empId', { maxLength: 20, readOnly: !!user, autoFocus: !user })}
          {input('uName', 'Name', 'name', { maxLength: 80, autoFocus: !!user })}
          {input('uDept', 'Department (optional)', 'department', { maxLength: 80 })}
          <div><label htmlFor="uPass">Password</label><div className="pass-row">
            <input id="uPass" type={show ? 'text' : 'password'} maxLength="64" autoComplete="new-password" value={v.password} onChange={set('password')} />
            <button className="btn secondary small" type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></div>
          <div><label htmlFor="uStatus">Status</label><select id="uStatus" value={v.status} onChange={set('status')}><option>Active</option><option>Inactive</option></select></div>
        </div>
        <fieldset className="menu-access">
          <legend>Menu Access {admin && '(Admin gets all menus)'}</legend>
          {MENUS.map(([id, label]) => <label key={id}><input type="checkbox" checked={admin || v.menus.includes(id)} disabled={admin} onChange={() => toggle(id)} /> {label}</label>)}
          <label><input type="checkbox" checked={admin} onChange={e => { const on = e.target.checked; setV(x => ({ ...x, type: on ? 'Admin' : user && user.type !== 'Admin' ? user.type : 'Common' })); }} /> Admin</label>
        </fieldset>
        <p className="warn">{note}</p>
        <div className="modalactions"><button className="btn secondary" type="button" onClick={onClose}>Cancel</button><button className="btn" type="button" onClick={save} disabled={busy}>Save</button></div>
      </div>
    </div>
  );
}
