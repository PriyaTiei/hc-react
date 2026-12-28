import { useCallback, useEffect, useState } from 'react';
import ColumnFilter from '../../components/ColumnFilter.jsx';
import Modal from '../../components/Modal.jsx';
import VolumeUpload from './VolumeUpload.jsx';
import { getVolumes, getVolumeHistory, saveVolumes, deleteVolume } from './idealPlanService.js';
import { monthLabel, monthFromNow } from './planFormat.js';

const FIXED = ['updateMonth', 'division', 'type', 'uom'];
const NAMES = ['Update Month', 'Division', 'Type', 'UOM'];

export default function VolumeTab({ admin }) {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('Loading Volume...');
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({});
  const [popup, setPopup] = useState(null);
  const [editor, setEditor] = useState(null);
  const [upload, setUpload] = useState(false);
  const [history, setHistory] = useState(null);
  const closePopup = useCallback(() => setPopup(null), []);

  async function load() {
    try {
      const data = await getVolumes();
      setRows(data.sort((a, b) => b.updateMonth.localeCompare(a.updateMonth) || a.division.localeCompare(b.division)));
      setMessage('');
    } catch (e) { setMessage('Volume database error: ' + e.message); }
  }
  useEffect(() => { load(); }, []);

  const columns = [...FIXED, ...[...new Set(rows.flatMap(r => Object.keys(r.months || {})))].sort()];
  const label = (c, i) => i < 4 ? NAMES[i] : monthLabel(c);
  const cell = (r, c) => c === 'updateMonth' ? monthLabel(r.updateMonth) : FIXED.includes(c) ? r[c] : String(r.months?.[c] ?? '');
  const passes = (r, skip) => Object.entries(filters).every(([c, set]) => c === skip || set.has(cell(r, c)));
  const visible = rows.filter(r => passes(r));
  const chosen = rows.find(r => r.key === selected);

  const openEditor = r => setEditor({ key: r?.key || null, error: '', updateMonth: r?.updateMonth || monthFromNow(0), division: r?.division || '', type: r?.type || '', uom: r?.uom || '',
    months: r ? Object.entries(r.months).sort(([a], [b]) => a.localeCompare(b)).map(([m, q], id) => ({ id, m, q: String(q ?? '') })) : [{ id: 0, m: monthFromNow(1), q: '' }] });
  const change = patch => setEditor(x => ({ ...x, ...patch }));
  const setMonth = (id, patch) => setEditor(x => ({ ...x, months: x.months.map(m => m.id === id ? { ...m, ...patch } : m) }));

  async function submit(e) {
    e.preventDefault();
    try {
      const months = {};
      for (const { m, q } of editor.months) {
        if (!m) throw Error('Choose a forecast month.');
        if (Object.hasOwn(months, m)) throw Error('Duplicate forecast month: ' + m);
        months[m] = q === '' ? null : Number(q);
      }
      const { updateMonth, division, type, uom } = editor;
      const { key } = await saveVolumes({ records: [{ updateMonth, division, type, uom, months }], editingKey: editor.key, mode: 'manual' });
      setSelected(key); setEditor(null); await load();
    } catch (err) { change({ error: err.message }); }
  }
  async function remove() {
    if (!chosen || !window.confirm('Delete the selected Volume record? A history entry will be retained.')) return;
    try { await deleteVolume(chosen.key); setSelected(null); await load(); } catch (e) { window.alert(e.message); }
  }
  async function showHistory() {
    try { setHistory(await getVolumeHistory()); } catch (e) { window.alert(e.message); }
  }
  const button = (text, onClick, off) => <button className="btn" type="button" onClick={onClick} disabled={off}>{text}</button>;

  return (
    <section className="card volume-card">
      <div className="volume-toolbar">
        <div><strong>Volume Master</strong></div>
        <div className="plan-actions">
          {button('+ New', () => openEditor(null), !admin)}
          {button('Edit', () => openEditor(chosen), !admin || !chosen)}
          {button('Delete', remove, !admin || !chosen)}
          {button('History', showHistory)}
          {button('Excel Upload', () => setUpload(true), !admin)}
        </div>
      </div>
      <div className="volume-master-layout">
        <div className="tablewrap volume-list"><table>
          <thead><tr><th>Select</th>{columns.map((c, i) => <th key={c}>{label(c, i)}{i < 3 && <>{' '}<button type="button" aria-label={'Filter ' + label(c, i)}
            className={'volume-filter-button' + (filters[c] ? ' is-filtered' : '')} onClick={e => setPopup({ c, title: label(c, i), rect: e.currentTarget.getBoundingClientRect() })}>▾</button></>}</th>)}</tr></thead>
          <tbody>
            {visible.map(r => <tr key={r.key} className={selected === r.key ? 'selected' : ''}>
              <td><input type="checkbox" className="volume-check" aria-label={'Select ' + r.division} checked={selected === r.key} onChange={e => setSelected(e.target.checked ? r.key : null)} /></td>
              {columns.map(c => <td key={c}>{cell(r, c)}</td>)}</tr>)}
            {!visible.length && <tr><td colSpan={columns.length + 1}>{message || 'No Volume records match the current filters.'}</td></tr>}
          </tbody>
        </table></div>
        {editor && <form className="volume-editor" onSubmit={submit}>
          <h3>{editor.key ? 'Edit Volume' : 'New Volume'}</h3>
          {FIXED.map((f, i) => <label key={f}>{NAMES[i]}<input type={i ? 'text' : 'month'} required value={editor[f]} onChange={e => change({ [f]: e.target.value })} /></label>)}
          <div className="volume-month-title">Forecast months and quantities</div>
          <div>{editor.months.map(row => <div className="volume-month-row" key={row.id}>
            <input type="month" aria-label="Forecast month" required value={row.m} onChange={e => setMonth(row.id, { m: e.target.value })} />
            <input type="number" min="0" step="1" placeholder="Quantity" aria-label="Volume quantity" value={row.q} onChange={e => setMonth(row.id, { q: e.target.value })} />
            <button type="button" aria-label="Remove month" onClick={() => change({ months: editor.months.filter(m => m.id !== row.id) })}>×</button>
          </div>)}</div>
          <button type="button" className="btn volume-secondary" onClick={() => change({ months: [...editor.months, { id: Date.now(), m: '', q: '' }] })}>+ Add Month</button>
          <div className="plan-actions"><button className="btn" type="submit">Save</button><button className="btn volume-secondary" type="button" onClick={() => setEditor(null)}>Cancel</button></div>
          <p className="hint">{editor.error}</p>
        </form>}
      </div>
      <p className="hint">{visible.length} volume rows displayed · {rows.length} total</p>
      {popup && <ColumnFilter key={popup.c} title={'Filter: ' + popup.title} rect={popup.rect} allowed={filters[popup.c]} onClose={closePopup}
        options={[...new Set(rows.filter(r => passes(r, popup.c)).map(r => cell(r, popup.c)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))}
        onApply={set => { setFilters(f => { const n = { ...f }; if (set) n[popup.c] = set; else delete n[popup.c]; return n; }); setPopup(null); }} />}
      {upload && <VolumeUpload onClose={() => setUpload(false)} onSaved={async () => { setUpload(false); await load(); }} />}
      {history && <Modal title="Volume Revision History" onClose={() => setHistory(null)}><div className="history-list">
        {history.map(r => <div key={r.id}><strong>{r.at}</strong> · {r.action} · {r.key} · {r.fileName}<details><summary>View before / after</summary><pre>{JSON.stringify({ before: r.before, after: r.after }, null, 2)}</pre></details></div>)}
        {!history.length && 'No Volume history yet.'}
      </div></Modal>}
    </section>
  );
}
