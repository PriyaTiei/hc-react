import { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { loadExcel } from '../../services/excel.js';
import { saveVolumes } from './idealPlanService.js';
import { monthKey, monthLabel, monthFromNow } from './planFormat.js';

export default function VolumeUpload({ onClose, onSaved }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('No file selected.');
  const [busy, setBusy] = useState(false);

  async function template() {
    const XLSX = await loadExcel();
    const months = Array.from({ length: 13 }, (_, i) => monthLabel(monthFromNow(i + 1)));
    const ws = XLSX.utils.aoa_to_sheet([['UPDATE MONTH', 'DIVISION', 'TYPE', 'UOM', ...months]]);
    ws['!cols'] = [18, 20, 20, 12, ...months.map(() => 14)].map(wch => ({ wch }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Volume'); XLSX.writeFile(wb, 'Volume_Upload_Template.xlsx');
  }
  async function preview() {
    setResult(null);
    if (!file) return setStatus('Choose an Excel file.');
    try {
      const XLSX = await loadExcel();
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const grid = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames.includes('Volume') ? 'Volume' : wb.SheetNames[0]], { header: 1, defval: '' });
      if (grid.length < 2) throw Error('No data rows.');
      const headers = grid[0].map((v, i) => i >= 4 && monthKey(v, XLSX) ? monthLabel(monthKey(v, XLSX)) : String(v ?? '').trim());
      if (['UPDATE MONTH', 'DIVISION', 'TYPE', 'UOM'].some((x, i) => (headers[i] || '').toUpperCase() !== x)) throw Error('First four headers must be UPDATE MONTH, DIVISION, TYPE, UOM.');
      const months = grid[0].slice(4).map(v => monthKey(v, XLSX));
      if (!months.length || months.some(m => !m) || new Set(months).size !== months.length) throw Error('Forecast column headings must be unique months such as Jan-27.');
      const batch = [], keys = new Set();
      for (let i = 1; i < grid.length; i++) {
        const row = grid[i];
        if (row.every(v => v === '' || v == null)) continue;
        const updateMonth = monthKey(row[0], XLSX);
        const [division, type, uom] = [1, 2, 3].map(j => String(row[j] ?? '').trim());
        if (!updateMonth) throw Error('Row ' + (i + 1) + ': invalid Update Month.');
        if (!division || !type || !uom) throw Error('Update Month, Division, Type and UOM are required.');
        const quantities = {};
        months.forEach((m, j) => {
          const raw = row[j + 4], n = raw === '' || raw == null ? null : Number(raw);
          if (m <= updateMonth) throw Error('Forecast month ' + monthLabel(m) + ' must be later than Update Month.');
          if (n !== null && (!Number.isSafeInteger(n) || n < 0)) throw Error('Quantities must be non-negative whole numbers.');
          quantities[m] = n;
        });
        const key = [updateMonth, division.toUpperCase(), type.toUpperCase(), uom.toUpperCase()].join('|');
        if (keys.has(key)) throw Error('Duplicate row ' + (i + 1) + ': ' + key);
        keys.add(key); batch.push({ updateMonth, division, type, uom, months: quantities });
      }
      if (!batch.length) throw Error('No Volume records found.');
      setResult({ batch, months, headers, fileName: file.name });
      setStatus('Validated ' + batch.length + ' rows, ' + months.length + ' months. Matching records will be replaced.');
    } catch (e) { setStatus('Validation error: ' + e.message); }
  }
  async function save() {
    setBusy(true);
    try { await saveVolumes({ records: result.batch, mode: 'upload', fileName: result.fileName }); await onSaved(); }
    catch (e) { setStatus('Save failed: ' + e.message); setBusy(false); }
  }
  return (
    <Modal title="Volume Excel Upload" closeLabel="Cancel" onClose={onClose}>
      <p className="hint">Columns: Update Month, Division, Type, UOM, then months.</p>
      <button type="button" className="btn" onClick={template}>Download Excel Template</button>
      <div className="volume-upload-fields"><label>Choose Excel file<input type="file" accept=".xlsx,.xls" onChange={e => { setFile(e.target.files[0] || null); setResult(null); setStatus('File selected. Click Read & Preview.'); }} /></label></div>
      <div className="plan-actions">
        <button type="button" className="btn" onClick={preview} disabled={busy}>Read &amp; Preview</button>
        <button type="button" className="btn" onClick={save} disabled={!result || busy}>Save Validated Volume</button>
      </div>
      <div className="status">{status}</div>
      {result && <div className="tablewrap"><table>
        <thead><tr>{result.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{result.batch.slice(0, 8).map((r, i) => <tr key={i}>{[monthLabel(r.updateMonth), r.division, r.type, r.uom, ...result.months.map(m => r.months[m] ?? '')].map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
      </table></div>}
    </Modal>
  );
}
