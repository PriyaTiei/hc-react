import { useState } from 'react';
import { get, post } from './mpBudgetService.js';
import { useFilters } from '../../components/filters.jsx';
import { cell, today } from './format.js';

const newestFirst = (a, b) => b.localeCompare(a);
const FIELDS = [['effective', 'Effective Date'], ['code', 'Dept Code'], ['amrutName', 'Department (AMRUT)'], ['groupName', 'Department Group (AMRUT)'], ['appName', 'Department (HC Tracker App)']];

export default function DeptMaster({ rows, reload, admin, dialog }) {
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null); // { editingKey, values, feedback }
  function status(d) {
    if (d.status === 'Inactive') return 'Expired';
    const t = today();
    if (d.effective && d.effective > t) return 'Upcoming';
    return rows.some(x => x.code === d.code && x.key !== d.key && (x.effective || '') > (d.effective || '') && x.effective <= t) ? 'Expired' : 'Active';
  }
  const columns = [...FIELDS.map(([key, label]) => ({ key, label, get: d => cell(d[key]), sort: key === 'effective' ? newestFirst : undefined })), { key: 'status', label: 'Status', get: status }];
  const sorted = [...rows].sort((a, b) => a.code.localeCompare(b.code) || (b.effective || '').localeCompare(a.effective || ''));
  const f = useFilters(sorted, columns);
  const chosen = rows.find(d => d.key === selected);
  const open = d => setForm({ editingKey: d?.key || null, values: Object.fromEntries(FIELDS.map(([k]) => [k, d?.[k] || ''])), feedback: '' });

  async function save() {
    const v = form.values, key = v.code.trim() + '|' + v.effective;
    if (form.editingKey && v.code.trim() && form.editingKey !== key && !window.confirm('Changing Dept Code or Effective Date changes the record key. Continue?')) return;
    try {
      await post('/departments/save', { record: v, editingKey: form.editingKey });
      await reload(); setSelected(null); setForm(null); dialog('Saved', 'Department saved.');
    } catch (e) { setForm(x => ({ ...x, feedback: e.message })); }
  }
  async function remove() {
    if (!chosen || !window.confirm('Permanently delete department record ' + chosen.key + '?')) return;
    try {
      await post('/departments/delete', { key: chosen.key });
      await reload(); setSelected(null); dialog('Deleted', 'Department record deleted.');
    } catch (e) { dialog('Delete failed', e.message); }
  }
  async function history() {
    try {
      const list = await get('/departments/history');
      dialog('Department History', list.length ? list.map(r => `${new Date(r.at).toLocaleString()} | ${r.text}`).join('\n') : 'No department changes recorded yet.');
    } catch (e) { dialog('History error', e.message); }
  }
  return (
    <div className="panel">
      <div className="master-toolbar"><div className="master-actions">
        <button className="btn primary" type="button" disabled={!admin} onClick={() => { setSelected(null); open(); }}>+ New</button>
        <button className="btn" type="button" disabled={!admin || !chosen} onClick={() => open(chosen)}>Edit</button>
        <button className="btn" type="button" disabled={!admin || !chosen} onClick={remove}>Delete</button>
        <button className="btn" type="button" onClick={history}>History</button>
      </div></div>
      <div className="master-layout">
        <div className="gridwrap" onScroll={f.close}><table className="master-table wrap-table" id="deptTable">
          <thead><tr><th>Select</th>{columns.map(c => <th key={c.key}><span className="thwrap"><span>{c.label}</span>{f.button(c.key)}</span></th>)}</tr></thead>
          <tbody id="deptBody">
            {f.visible.map(d => <tr key={d.key}>
              <td><input type="checkbox" aria-label={'Select ' + d.key} checked={selected === d.key} onChange={e => setSelected(e.target.checked ? d.key : null)} /></td>
              {[d.effective || '—', d.code, d.amrutName, d.groupName || '', d.appName || ''].map((v, i) => <td key={i}>{v}</td>)}
              <td><span className={'status ' + status(d).toLowerCase()}>{status(d)}</span></td>
            </tr>)}
            {!f.visible.length && <tr><td colSpan="7" className="empty">{rows.length ? 'No matching departments. Change or clear a column filter (▾ in the header).' : 'No departments yet. Use + New.'}</td></tr>}
          </tbody>
        </table></div>
        {form && <div className="drawer">
          <h2>{form.editingKey ? 'Edit Department' : 'New Department'}</h2>
          <div className="drawer-grid">{FIELDS.map(([k, label]) => <label key={k}>{k === 'appName' ? label + ' - optional' : label}
            <input type={k === 'effective' ? 'date' : 'text'} maxLength={k === 'code' ? 20 : undefined} value={form.values[k]}
              onChange={e => { const v = e.target.value; setForm(x => ({ ...x, values: { ...x.values, [k]: v } })); }} /></label>)}</div>
          <div className="drawer-actions"><button className="btn primary" type="button" onClick={save}>Save</button><button className="btn" type="button" onClick={() => setForm(null)}>Cancel</button></div>
          <div className="feedback" aria-live="polite">{form.feedback}</div>
        </div>}
      </div>
      {f.popup}
    </div>
  );
}
