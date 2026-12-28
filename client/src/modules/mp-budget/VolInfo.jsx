import { useEffect, useState } from 'react';
import { loadExcel } from '../../services/excel.js';
import { get } from './mpBudgetService.js';
import { useFilters } from '../../components/filters.jsx';
import { cell, shortMonth } from './format.js';

const FIXED = [['updateMonth', 'Update Month'], ['division', 'Division'], ['type', 'Type'], ['uom', 'UOM']];

export default function VolInfo() {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('Loading Volume Master records...');
  useEffect(() => {
    get('/volumes').then(d => {
      setRows(d.sort((a, b) => String(b.updateMonth).localeCompare(String(a.updateMonth)) || String(a.division).localeCompare(String(b.division))));
      setMessage('');
    }).catch(e => setMessage('Volume read error: ' + e.message));
  }, []);
  const months = [...new Set(rows.flatMap(r => Object.keys(r.months || {})))].filter(m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m)).sort();
  const columns = [...FIXED.map(([key, label]) => ({ key, label })), ...months.map(m => ({ key: m, label: shortMonth(m) }))];
  const value = (r, k) => k === 'updateMonth' ? (/^\d{4}-\d{2}$/.test(r.updateMonth || '') ? shortMonth(r.updateMonth) : r.updateMonth || '') : FIXED.some(f => f[0] === k) ? r[k] ?? '' : r.months?.[k] ?? '';
  const f = useFilters(rows, columns.map(c => ({ ...c, get: r => cell(value(r, c.key)) })));
  async function download() {
    const XLSX = await loadExcel();
    const ws = XLSX.utils.aoa_to_sheet([columns.map(c => c.label), ...f.visible.map(r => columns.map(c => value(r, c.key)))]);
    ws['!cols'] = columns.map((c, i) => ({ wch: i < 4 ? 18 : 14 }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Vol. Info'); XLSX.writeFile(wb, 'Vol_Info_Filtered.xlsx');
  }
  return (
    <div className="panel">
      <div className="section-head"><h2>Vol. Info</h2><button type="button" className="btn primary" onClick={download}>Excel Export</button></div>
      <p className="hint">View only.</p>
      <div className="gridwrap vol-info-wrap" onScroll={f.close}><table aria-label="Volume information" id="volInfoTable">
        <thead id="volInfoHead"><tr>{columns.map((c, i) => <th key={c.key}><span className="thwrap"><span>{c.label}</span>{i < 3 && f.button(c.key)}</span></th>)}</tr></thead>
        <tbody id="volInfoBody">
          {f.visible.map(r => <tr key={r.key}>{columns.map(c => <td key={c.key}>{String(value(r, c.key))}</td>)}</tr>)}
          {!f.visible.length && <tr><td colSpan={columns.length} className="empty">No matching Volume records.</td></tr>}
        </tbody>
      </table></div>
      <p className="notice">{message || f.visible.length + ' volume rows displayed · ' + rows.length + ' total'}</p>
      {f.popup}
    </div>
  );
}
