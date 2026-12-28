import { Fragment, useCallback, useEffect, useState } from 'react';
import { get, post } from './mpBudgetService.js';
import BudgetUpload from './BudgetUpload.jsx';
import { GROUPS, currentDepartments, deptLabel, monthLabel } from './format.js';

const DEMO = ['94', '150', '141', '142', '140', '143'];
const two = n => String(n).padStart(2, '0');
const thisMonth = () => { const d = new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1); };
const fyOf = month => { const [y, m] = month.split('-').map(Number); return m >= 4 ? y : y - 1; };
const fyLabel = y => `${y}–${String(y + 1).slice(-2)}`;
const fyMonths = y => Array.from({ length: 12 }, (_, i) => { const d = new Date(y, 3 + i, 1); return [d.getFullYear() + '-' + two(d.getMonth() + 1), d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })]; });
const valid = v => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 1000000);

export default function PlanTab({ section, active, departments, admin, dialog }) {
  const current = fyOf(thisMonth());
  const [month, setMonth] = useState(thisMonth());
  const [kind, setKind] = useState('HC');
  const [dept, setDept] = useState('All');
  const [records, setRecords] = useState([]);
  const [dirty, setDirty] = useState({});   // unsaved valid values
  const [typed, setTyped] = useState({});   // what the boxes show
  const [feedback, setFeedback] = useState('');
  const [upload, setUpload] = useState(false);
  const fy = fyOf(month);
  const years = [...new Set([...Array.from({ length: 8 }, (_, i) => current - 2 + i), fy])].sort();
  const active_ = currentDepartments(departments);
  const codes = dept !== 'All' ? [dept] : active_.length ? active_.map(d => d.code) : DEMO;
  const name = code => { const d = active_.find(x => x.code === code); return d ? deptLabel(d) : code; };

  const load = useCallback(async () => {
    try { setRecords(await get('/plans/' + section)); } catch (e) { setFeedback(e.message); }
  }, [section]);
  useEffect(() => { if (active) load(); }, [active, load, month, kind, dept]);

  const saved = new Map(records.map(r => [r.key, r.qty]));
  const keyFor = (code, row) => [section, month, kind, code, row].join('|');
  const shown = (code, row) => typed[keyFor(code, row)] ?? dirty[keyFor(code, row)] ?? saved.get([month, kind, code, row].join('|')) ?? '';
  const number = (code, row) => { const v = shown(code, row); return v !== '' && valid(v) ? Number(v) : 0; };
  const sum = (rows, cols) => rows.reduce((n, row) => n + cols.reduce((m, c) => m + number(c, row), 0), 0);
  const allRows = GROUPS.flatMap(g => g[1]);
  const unsaved = Object.keys(dirty).length;

  function change(code, row, v) {
    const key = keyFor(code, row);
    setTyped(t => ({ ...t, [key]: v }));
    if (valid(v)) { setDirty(d => ({ ...d, [key]: v })); setFeedback(''); }
  }
  async function save() {
    const prefix = [section, month, kind].join('|') + '|';
    const keys = Object.keys(dirty).filter(k => k.startsWith(prefix));
    if (!keys.length) return;
    try {
      await post('/plans/save', { section, entries: keys.map(k => { const p = k.split('|'); return { month, type: kind, dept: p[3], employeeType: p[4], qty: dirty[k] }; }) });
      await load();
      const drop = o => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
      setDirty(drop); setTyped(drop); setFeedback('Saved ' + keys.length + ' values.');
    } catch (e) { dialog('Save error', e.message); }
  }
  async function history() {
    try {
      const rows = await get(`/plans/${section}/history`);
      dialog('Plan History', rows.length ? rows.map(r => `${r.at.slice(0, 19)} | ${r.action} | ${r.record?.planMonth || ''}`).join('\n') : 'No history yet.');
    } catch (e) { dialog('History error', e.message); }
  }
  function exportCsv() {
    const data = records.filter(r => r.planMonth === month && r.planType === kind);
    const csv = [['PLAN MONTH', 'DEPT CODE', 'PLAN TYPE', 'EMPLOYEE TYPE', 'UNIT', 'QTY'], ...data.map(r => [r.planMonth, r.departmentCode, r.planType, r.employeeType, r.unit, r.qty])]
      .map(r => r.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), a = document.createElement('a');
    a.href = url; a.download = `${section}_${month}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function shift(delta) {
    const [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + delta, 1);
    setMonth(d.getFullYear() + '-' + two(d.getMonth() + 1));
  }
  function changeYear(y) {
    const list = fyMonths(y).map(x => x[0]);
    setMonth(list.includes(thisMonth()) ? thisMonth() : list[0]);
  }
  const title = `${section === 'budget' ? 'Budget Plan' : 'Recruitment Plan'} · ${kind} Plan · ${monthLabel(month)}`;
  return (<>
    <div className="panel">
      <div className="toolbar">
        <div className="field fy"><label htmlFor="fy">Financial Year</label><select id="fy" value={fy} onChange={e => changeYear(Number(e.target.value))}>{years.map(y => <option key={y} value={y}>{fyLabel(y)}</option>)}</select></div>
        <div className="field month"><label htmlFor="month">Month</label><div className="month-controls">
          <button type="button" className="month-arrow" aria-label="Previous month" onClick={() => shift(-1)}>▲</button>
          <select id="month" value={month} onChange={e => setMonth(e.target.value)}>{fyMonths(fy).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          <button type="button" className="month-arrow" aria-label="Next month" onClick={() => shift(1)}>▼</button>
        </div></div>
        <div className="field kind"><label htmlFor="kind">Plan Type</label><select id="kind" value={kind} onChange={e => setKind(e.target.value)}>{['HC', 'HW', 'OT'].map(k => <option key={k} value={k}>{k} Plan</option>)}</select></div>
        <div className="field dept"><label htmlFor="dept">Department</label><select id="dept" value={dept} onChange={e => setDept(e.target.value)}>
          <option value="All">All Departments</option>{active_.map(d => <option key={d.code} value={d.code}>{d.code + ' · ' + deptLabel(d)}</option>)}</select></div>
        <div className="actions">
          <button type="button" className="btn" disabled={!admin} onClick={() => section === 'budget' ? setUpload(true) : dialog('Recruitment', 'Excel upload is available for Budget Plan only.')}>Excel Upload</button>
          <button type="button" className="btn" onClick={exportCsv}>Excel Export</button>
          <button type="button" className="btn" onClick={history}>History</button>
        </div>
      </div>
      <div className="notice">Type values, then Save.</div>
    </div>
    <div className="panel">
      <div className="section-head"><h2>{title}</h2><div className="actions"><button type="button" className="btn" disabled={!admin || !unsaved} onClick={save}>Save</button></div></div>
      <div className="gridwrap"><table aria-label="Plan entry grid">
        <thead id="gridHead"><tr><th>Group</th><th>Employee Type</th>{codes.map(c => <th key={c} className="dept-code" title={name(c)}>{c}</th>)}<th>Total</th></tr></thead>
        <tbody id="gridBody">
          {GROUPS.map(([group, rows]) => <Fragment key={group}>
            {rows.map((row, i) => <tr key={row} className="plan-data-row">
              {i === 0 && <td className="group-col" rowSpan={rows.length}>{group}</td>}
              <td className="type-col">{row}</td>
              {codes.map(c => <td key={c}><input className="grid-input" type="number" min="0" max="1000000" step="1" title={name(c)} aria-label={`${row} ${c}`} readOnly={!admin}
                aria-invalid={!valid(shown(c, row))} value={shown(c, row)} onChange={e => change(c, row, e.target.value)} /></td>)}
              <td className="row-total">{sum([row], codes)}</td>
            </tr>)}
            <tr className="group-subtotal"><td colSpan="2">{group} Total</td>{codes.map(c => <td key={c}>{sum(rows, [c])}</td>)}<td>{sum(rows, codes)}</td></tr>
          </Fragment>)}
          <tr className="total"><td colSpan="2">Grand Total</td>{codes.map(c => <td key={c}>{sum(allRows, [c])}</td>)}<td>{sum(allRows, codes)}</td></tr>
        </tbody>
      </table></div>
      <div className="feedback" aria-live="polite">{unsaved ? 'Unsaved changes: ' + unsaved : feedback}</div>
    </div>
    {upload && <BudgetUpload month={month} kind={kind} departments={active_} dialog={dialog} onClose={() => setUpload(false)} onSaved={load} />}
  </>);
}
