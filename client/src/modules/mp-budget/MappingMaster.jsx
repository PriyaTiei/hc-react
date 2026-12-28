import { useState } from 'react';
import { get, post } from './mpBudgetService.js';
import { useFilters } from '../../components/filters.jsx';
import { cell, today } from './format.js';

const newestFirst = (a, b) => b.localeCompare(a);
const FIELDS = [['effective', 'Effective Date'], ['grade', 'Grade Code', 30, 'e.g. OP'], ['designation', 'Designation (AMRUT)', 100, 'e.g. MULTI SKILLED OPERATOR'], ['empType', 'Employee Type (HC App)', 60, 'e.g. TYPE-3']];

export default function MappingMaster({ rows, reload, admin, dialog }) {
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  function status(m) {
    const t = today();
    if (m.effective > t) return 'Upcoming';
    return rows.some(x => x.grade === m.grade && x.effective > m.effective && x.effective <= t) ? 'Expired' : 'Active';
  }
  const columns = [...FIELDS.map(([key, label]) => ({ key, label, get: m => cell(m[key]), sort: key === 'effective' ? newestFirst : undefined })), { key: 'status', label: 'Status', get: status }];
  const f = useFilters(rows, columns);
  const chosen = rows.find(m => m.id === selected);
  const open = m => setForm({ id: m?.id || null, key: m?.key, values: Object.fromEntries(FIELDS.map(([k]) => [k, m?.[k] || ''])), feedback: '' });

  async function save() {
    const v = form.values, key = v.grade.trim().toUpperCase() + '|' + v.effective;
    if (form.id && v.grade.trim() && form.key !== key && !window.confirm('Changing Grade or Effective Date changes the primary key. Continue?')) return;
    try {
      await post('/mappings/save', { record: v, id: form.id });
      await reload(); setSelected(null); setForm(null); dialog('Saved', 'Mapping saved.');
    } catch (e) { setForm(x => ({ ...x, feedback: e.message })); }
  }
  async function remove() {
    if (!chosen || !window.confirm('Permanently delete mapping ' + chosen.key + '?')) return;
    try {
      await post('/mappings/delete', { id: chosen.id });
      await reload(); setSelected(null); dialog('Deleted', 'Mapping deleted.');
    } catch (e) { dialog('Delete/audit issue', e.message); }
  }
  async function history() {
    try {
      const list = await get('/mappings/history');
      dialog('Mapping History', list.length ? list.map(r => `${new Date(r.at).toLocaleString()} | ${r.action} | ${r.scope}`).join('\n') : 'No mapping changes recorded yet.');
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
        <div className="gridwrap" onScroll={f.close}><table className="master-table" id="masterTable">
          <thead><tr><th>Select</th>{columns.map(c => <th key={c.key}><span className="thwrap"><span>{c.label}</span>{f.button(c.key)}</span></th>)}</tr></thead>
          <tbody>
            {f.visible.map(m => <tr key={m.id} style={{ cursor: 'pointer' }}>
              <td><input type="checkbox" aria-label={'Select ' + m.key} checked={selected === m.id} onChange={e => setSelected(e.target.checked ? m.id : null)} /></td>
              {FIELDS.map(([k]) => <td key={k}>{m[k]}</td>)}
              <td><span className={'status ' + status(m).toLowerCase()}>{status(m)}</span></td>
            </tr>)}
            {!f.visible.length && <tr><td colSpan="6" className="empty">{rows.length ? 'No matching mappings. Change or clear a column filter (▾ in the header).' : 'No mappings in the connected master store.'}</td></tr>}
          </tbody>
        </table></div>
        {form && <div className="drawer">
          <h2>{form.id ? 'Edit Mapping' : 'New Mapping'}</h2>
          <div className="drawer-grid">{FIELDS.map(([k, label, max, hint]) => <label key={k}>{label}
            <input type={k === 'effective' ? 'date' : 'text'} maxLength={max} placeholder={hint} value={form.values[k]}
              onChange={e => { const v = e.target.value; setForm(x => ({ ...x, values: { ...x.values, [k]: v } })); }} /></label>)}</div>
          <div className="drawer-actions"><button type="button" className="btn primary" onClick={save}>Save Mapping</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div>
          <div className="feedback" aria-live="polite">{form.feedback}</div>
        </div>}
      </div>
      {f.popup}
    </div>
  );
}
