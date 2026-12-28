import { useEffect, useState } from 'react';
import { loadExcel } from '../../services/excel.js';
export const number = n => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export async function exportExcel(rows, file) {
  try {
    const XLSX = await loadExcel();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Report');
    XLSX.writeFile(wb, file);
  } catch (e) { window.alert(e.message); }
}
export function Select({ id, label, value, onChange, options }) {
  return <div><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>;
}
export function Actions({ chart, setChart, onExport }) {
  return (
    <div className="tile-actions">
      <div className="switch"><button type="button" className={chart ? 'active' : ''} onClick={() => setChart(true)}>Chart</button><button type="button" className={chart ? '' : 'active'} onClick={() => setChart(false)}>Table</button></div>
      <button type="button" className="action" onClick={onExport}>Excel Export</button>
    </div>
  );
}
// Loads data again whenever the filters change.
export function useData(load, filters, onError) {
  const [data, setData] = useState([]);
  useEffect(() => {
    let current = true;
    load(filters).then(d => { if (current) setData(d); }).catch(e => onError(e.message));
    return () => { current = false; };
  }, [filters]);
  return data;
}
