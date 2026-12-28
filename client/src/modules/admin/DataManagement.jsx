import { useEffect, useState } from 'react';
import DataHistory from './DataHistory.jsx';
import EditRecord from './EditRecord.jsx';
import { getRecords, updateRecords, deleteRecords } from './dataService.js';

const MODES = [['editPlan', '✎ Edit Plan'], ['editActual', '✎ Edit Actual'], ['deletePlan', '▤ Delete Plan'], ['deleteActual', '▤ Delete Actual']];
const PAGE = 50;
export const text = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const none = { date: '', dept: '', type: '', extra: '', q: '' };

export default function DataManagement() {
  const [mode, setMode] = useState('editPlan');
  const [records, setRecords] = useState([]);
  const [f, setF] = useState(none);
  const [selected, setSelected] = useState(new Set());
  const [page, setPage] = useState(0);
  const [field, setField] = useState('');
  const [newValue, setNewValue] = useState('');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState({ text: '', bad: false });
  const [version, setVersion] = useState(0); // reloads the history
  const [busy, setBusy] = useState(false);

  const plan = mode.endsWith('Plan'), edit = mode.startsWith('edit'), kind = plan ? 'plan' : 'actual';
  const keys = plan ? { date: 'effectiveDate', dept: 'department', type: 'planType', extra: 'employeeType' } : { date: 'asOnDate', dept: 'Department', type: 'Designation', extra: 'ActualLeavingDate' };
  const labels = plan ? ['Plan Effective Date', 'Plan Type', 'Employee Type'] : ['As-On Date', 'Designation', 'Actual Leaving Date'];
  const say = (t, bad = false) => setMessage({ text: t, bad });

  async function load() {
    try { setRecords(await getRecords(kind)); setVersion(v => v + 1); } catch (e) { say(e.message, true); }
  }
  useEffect(() => { setRecords([]); setF(none); setSelected(new Set()); setPage(0); say(''); load(); }, [mode]);

  const columns = [...new Set(['id', ...records.flatMap(r => Object.keys(r)), ...(plan ? [] : ['ActualLeavingDate'])])];
  const editable = columns.filter(c => c !== 'id' && c !== keys.date);
  const chosenField = editable.includes(field) ? field : editable[0] || '';
  const unique = k => [...new Set(records.map(r => text(r[k])).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const q = f.q.trim().toLowerCase();
  const filtered = records.filter(r => ['date', 'dept', 'type', 'extra'].every(n => !f[n] || text(r[keys[n]]) === f[n]) && (!q || Object.values(r).some(v => text(v).toLowerCase().includes(q))));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages - 1);
  const all = filtered.length > 0 && filtered.every(r => selected.has(r.id));
  const some = filtered.some(r => selected.has(r.id));
  const mark = (ids, on) => setSelected(s => { const n = new Set(s); ids.forEach(id => on ? n.add(id) : n.delete(id)); return n; });
  const filter = (name, value) => { setF(x => ({ ...x, [name]: value })); setPage(0); };
  const select = (id, label, name) => <div><label htmlFor={id}>{label}</label><select id={id} value={f[name]} onChange={e => filter(name, e.target.value)}>
    <option value="">All</option>{unique(keys[name]).map(v => <option key={v}>{v}</option>)}</select></div>;

  async function run(work) {
    setBusy(true);
    try { await work(); } catch (e) { say(e.message, true); }
    setBusy(false);
  }
  const batch = () => run(async () => {
    const ids = records.filter(r => selected.has(r.id)).map(r => r.id);
    if (!chosenField) return say('Choose an editable field.', true);
    if (!ids.length) return say('Select records first.', true);
    if (!window.confirm(`Update field "${chosenField}" in ${ids.length} ${plan ? 'Plan' : 'Actual'} records?`)) return;
    const { updated } = await updateRecords({ kind, ids, fields: { [chosenField]: newValue } });
    say(`Updated ${updated} record(s).`); await load();
  });
  const saveOne = fields => run(async () => {
    const { updated } = Object.keys(fields).length ? await updateRecords({ kind, ids: [editing.id], fields, single: true }) : { updated: 0 };
    setEditing(null); say(updated ? 'Record updated.' : 'No changes detected.'); if (updated) await load();
  });
  const remove = date => run(async () => {
    const ids = records.filter(r => selected.has(r.id)).map(r => r.id);
    const count = date ? records.filter(r => text(r[keys.date]) === date).length : ids.length;
    if (!count) return say('No matching records to delete.', true);
    if (!window.confirm(`Delete ${count} ${plan ? 'Plan' : 'Actual'} records (${date ? 'Entire date ' + date : 'Selected records'})? This cannot be undone.`)) return;
    const r = await deleteRecords({ kind, ids, date });
    setSelected(new Set()); say(`Deleted ${r.deleted} records.`); await load();
  });

  return (<>
    <section className="panel"><div className="modes">{MODES.map(([id, label]) => <button key={id} type="button" className={'mode' + (mode === id ? ' active' : '')} onClick={() => setMode(id)}>{label}</button>)}</div></section>
    <section className="panel">
      <h3>{MODES.find(m => m[0] === mode)[1].slice(2)}</h3>
      <div className="filters">
        {select('dateFilter', labels[0], 'date')}
        {select('departmentFilter', 'Department', 'dept')}
        {select('typeFilter', labels[1], 'type')}
        {select('extraFilter', labels[2], 'extra')}
        <div><label htmlFor="search">Search all columns</label><input id="search" type="search" placeholder="ID, name, activity..." value={f.q} onChange={e => filter('q', e.target.value)} /></div>
      </div>
      <div className="actions">
        <span className="muted count">{filtered.length} filtered / {records.length} total · {selected.size} selected</span>
        <button className="btn secondary" type="button" onClick={() => mark(filtered.map(r => r.id), true)}>Select all filtered</button>
        <button className="btn secondary" type="button" onClick={() => setSelected(new Set())}>Clear selection</button>
        <button className="btn secondary" type="button" onClick={load}>↻ Refresh</button>
      </div>
      {edit ? <div className="batch">
        <div><label htmlFor="editField">Field to update for selected rows</label><select id="editField" value={chosenField} onChange={e => setField(e.target.value)}>{editable.map(c => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="editValue">New value</label><input id="editValue" placeholder="Enter replacement value" value={newValue} onChange={e => setNewValue(e.target.value)} /></div>
        <button className="btn" type="button" disabled={busy || !selected.size} onClick={batch}>Update selected</button>
      </div> : <div className="actions">
        <button className="btn danger" type="button" disabled={busy || !selected.size} onClick={() => remove(null)}>Delete selected</button>
        <button className="btn danger" type="button" disabled={busy || !f.date} onClick={() => remove(f.date)}>Delete entire selected date</button>
        <span className="muted">Deleting a whole date also removes its upload history.</span>
      </div>}
      <div className="tablewrap"><table id="dataTable">
        <thead><tr>
          <th><input type="checkbox" title="Select all filtered" checked={all} ref={el => { if (el) el.indeterminate = some && !all; }} onChange={e => mark(filtered.map(r => r.id), e.target.checked)} /></th>
          {columns.map(c => <th key={c}>{c}</th>)}{edit && <th>Action</th>}
        </tr></thead>
        <tbody>{filtered.slice(current * PAGE, (current + 1) * PAGE).map(r => <tr key={r.id}>
          <td><input type="checkbox" aria-label={'Select record ' + r.id} checked={selected.has(r.id)} onChange={e => mark([r.id], e.target.checked)} /></td>
          {columns.map(c => <td key={c} title={text(r[c])}>{text(r[c])}</td>)}
          {edit && <td><button type="button" className="btn small" onClick={() => setEditing(r)}>✎ Edit</button></td>}
        </tr>)}</tbody>
      </table></div>
      <div className="pagination">
        <button className="btn secondary" type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
        <span className="muted">Page {current + 1} of {pages}</span>
        <button className="btn secondary" type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
      </div>
      <div className={'notice ' + (message.bad ? 'error' : 'ok')} role="status" aria-live="polite">{message.text}</div>
    </section>
    <DataHistory version={version} />
    {editing && <EditRecord title={`Edit ${plan ? 'Plan' : 'Actual'} record #${editing.id}`} record={editing} fields={editable} onSave={saveOne} onClose={() => setEditing(null)} />}
  </>);
}
