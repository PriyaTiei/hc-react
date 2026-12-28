import { useCallback, useEffect, useState } from 'react';
import ColumnFilter from '../../components/ColumnFilter.jsx';
import Modal from '../../components/Modal.jsx';
import PlanUpload from './PlanUpload.jsx';
import { loadExcel } from '../../services/excel.js';
import { getPlans, getPlanHistory, savePlan, deletePlans } from './idealPlanService.js';
import { FIELDS, today } from './planFormat.js';

const COLUMNS = [...FIELDS, 'Status'];
function groupPlans(records) {
  const map = new Map();
  for (const p of records) {
    const key = JSON.stringify([p.effectiveDate, String(p.department || '').trim().toUpperCase(), p.planType]);
    if (!map.has(key)) map.set(key, { key, effectiveDate: p.effectiveDate, department: p.department, planType: p.planType, base: p.base ?? '', taktTimeSec: p.taktTimeSec ?? '', totalCycleTimeSec: p.totalCycleTimeSec ?? '', numberOfShifts: p.numberOfShifts ?? '', hc: {} });
    map.get(key).hc[p.employeeType] = p.planHC;
  }
  return [...map.values()].sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate) || a.department.localeCompare(b.department));
}

export default function PlanTab({ admin }) {
  const [groups, setGroups] = useState([]);
  const [message, setMessage] = useState('Loading plans...');
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({});
  const [popup, setPopup] = useState(null);
  const [editor, setEditor] = useState(null); // { key, values, error }
  const [upload, setUpload] = useState(false);
  const [history, setHistory] = useState(null);
  const closePopup = useCallback(() => setPopup(null), []);

  async function load() {
    try { setGroups(groupPlans(await getPlans())); setMessage(''); } catch (e) { setMessage(e.message); }
  }
  useEffect(() => { load(); }, []);

  const status = g => {
    const now = today();
    if (g.effectiveDate > now) return 'Upcoming';
    return groups.some(x => x !== g && x.department.toUpperCase() === g.department.toUpperCase() && x.planType === g.planType && x.effectiveDate > g.effectiveDate && x.effectiveDate <= now) ? 'Expired' : 'Active';
  };
  const values = g => [g.effectiveDate, g.department, g.base, g.taktTimeSec, g.totalCycleTimeSec, g.numberOfShifts, g.planType, g.hc.Trainee ?? '', g.hc['Type-3'] ?? '', g.hc['AE/TL'] ?? '', status(g)].map(v => String(v ?? ''));
  const passes = (g, skip) => { const v = values(g); return Object.entries(filters).every(([i, set]) => Number(i) === skip || set.has(v[i])); };
  const visible = groups.filter(g => passes(g));
  const chosen = groups.find(g => g.key === selected);

  function openEditor(g) {
    const v = g ? values(g).slice(0, 10) : ['', '', '', '', '', '', 'Ideal', '0', '0', '0'];
    setEditor({ key: g?.key || null, values: g ? v.map((x, i) => i >= 7 && x === '' ? '0' : x) : v, error: '' });
  }
  async function submit(e) {
    e.preventDefault();
    try {
      const { key } = await savePlan(Object.fromEntries(FIELDS.map((f, i) => [f, String(editor.values[i]).trim()])), editor.key);
      setEditor(null); setSelected(key); await load();
    } catch (err) { setEditor(x => ({ ...x, error: err.message })); }
  }
  async function remove(allDate) {
    if (!chosen) return;
    const count = groups.filter(g => g.effectiveDate === chosen.effectiveDate).length;
    const label = allDate ? 'ALL ' + count + ' plans dated ' + chosen.effectiveDate : 'the selected plan for ' + chosen.department;
    if (!window.confirm('Delete ' + label + '? This cannot be undone.')) return;
    try { await deletePlans(chosen.key, allDate); setSelected(null); setEditor(null); await load(); } catch (e) { window.alert(e.message); }
  }
  async function showHistory() {
    try { setHistory(await getPlanHistory()); } catch (e) { window.alert(e.message); }
  }
  async function template() {
    const XLSX = await loadExcel();
    const ws = XLSX.utils.aoa_to_sheet([FIELDS]);
    ws['!cols'] = [18, 29, 16, 18, 22, 18, 15, 16, 12, 12].map(wch => ({ wch }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Plan'); XLSX.writeFile(wb, 'Plan_Upload_Template.xlsx');
  }
  const button = (label, onClick, off, tone = '') => <button className={'btn ' + tone} type="button" onClick={onClick} disabled={off}>{label}</button>;

  return (
    <section className="card plan-master">
      <div className="plan-toolbar"><div className="plan-actions">
        {button('+ New', () => openEditor(null), !admin, 'primary')}
        {button('Edit', () => openEditor(chosen), !admin || !chosen)}
        {button('Delete', () => remove(false), !admin || !chosen, 'danger')}
        {button('Delete Effective Date', () => remove(true), !admin || !chosen, 'danger')}
        {button('History', showHistory)}
        {button('Excel Upload', () => setUpload(true), !admin, 'primary')}
      </div></div>
      <div className="plan-master-layout">
        <div className="tablewrap plan-list"><table>
          <thead><tr><th>Select</th>{COLUMNS.map((c, i) => <th className="filter-th" key={c}><span>{c}</span><button type="button" aria-label={'Filter ' + c} title={'Filter ' + c}
            className={'column-filter' + (filters[i] ? ' is-filtered' : '')} onClick={e => setPopup(popup?.i === i ? null : { i, rect: e.currentTarget.getBoundingClientRect() })}>▾</button></th>)}</tr></thead>
          <tbody>
            {visible.map(g => <tr key={g.key} className={selected === g.key ? 'selected' : ''}>
              <td><input type="checkbox" className="plan-check" aria-label={'Select ' + g.department} checked={selected === g.key} onChange={e => setSelected(e.target.checked ? g.key : null)} /></td>
              {values(g).map((v, i) => <td key={i}>{v}</td>)}</tr>)}
            {!visible.length && <tr><td colSpan="12">{message || 'No matching plan records. Clear column filters to show all.'}</td></tr>}
          </tbody>
        </table></div>
        {editor && <form className="plan-editor" onSubmit={submit}>
          <h3>{editor.key ? 'Edit Plan' : 'New Plan'}</h3>
          <div>{FIELDS.map((f, i) => {
            const set = e => { const v = e.target.value; setEditor(x => ({ ...x, values: x.values.map((old, j) => j === i ? v : old) })); };
            return <label key={f}>{f}{i === 6
              ? <select value={editor.values[i]} onChange={set}><option>Ideal</option><option>Budgeted</option></select>
              : <input required value={editor.values[i]} onChange={set} type={i === 0 ? 'date' : i >= 7 || i === 5 ? 'number' : 'text'} {...(i >= 7 || i === 5 ? { min: 0, step: 1 } : {})} />}</label>;
          })}</div>
          <div className="plan-actions"><button className="btn" type="submit">Save</button>{button('Cancel', () => setEditor(null))}</div>
          <p className="hint">{editor.error}</p>
        </form>}
      </div>
      <p className="hint">{visible.length} plan rows displayed · {groups.length} total</p>
      {popup && <ColumnFilter key={popup.i} title={'Filter: ' + COLUMNS[popup.i]} rect={popup.rect} allowed={filters[popup.i]} onClose={closePopup}
        options={[...new Set(groups.filter(g => passes(g, popup.i)).map(g => values(g)[popup.i]))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))}
        onApply={set => { setFilters(f => { const n = { ...f }; if (set) n[popup.i] = set; else delete n[popup.i]; return n; }); setPopup(null); }} />}
      {upload && <PlanUpload onClose={() => setUpload(false)} onTemplate={template} onSaved={async () => { setUpload(false); await load(); }} />}
      {history && <Modal title="Plan Change History" onClose={() => setHistory(null)}><div className="history-list">
        {history.map(r => <div key={r.id}>{r.uploadedAt || ''} · {r.action || 'Excel Upload'} · {r.detail || r.fileName || ''} · {r.recordCount ?? ''}</div>)}
        {!history.length && 'No history yet.'}
      </div></Modal>}
    </section>
  );
}
