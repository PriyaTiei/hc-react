import { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { loadExcel } from '../../services/excel.js';
import { uploadPlans } from './idealPlanService.js';
import { PREVIEW, isoDate, validatePlanRows } from './planFormat.js';

export default function PlanUpload({ onClose, onTemplate, onSaved }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('No file selected. No data has been saved.');
  const [busy, setBusy] = useState(false);

  async function preview() {
    setResult(null);
    if (!file) return setStatus('Please select a Plan Excel file.');
    if (!/\.(xlsx|xls)$/i.test(file.name)) return setStatus('Choose an .xlsx or .xls workbook.');
    try {
      const XLSX = await loadExcel();
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const sheet = book.SheetNames.includes('Plan') ? 'Plan' : book.SheetNames[0];
      if (!sheet) throw Error('No worksheet found.');
      const rows = XLSX.utils.sheet_to_json(book.Sheets[sheet], { defval: '' });
      if (!rows.length) throw Error('No Plan records found.');
      const plans = validatePlanRows(rows, XLSX);
      const count = type => rows.filter(r => String(r['Plan Type']).trim().toLowerCase() === type).length;
      setResult({ plans, fileName: file.name, total: rows.length, ideal: count('ideal'), budgeted: count('budgeted'),
        first: rows.slice(0, 10).map(r => PREVIEW.map(k => k === 'Effective Date' ? isoDate(r[k], XLSX) : String(r[k] ?? ''))) });
      setStatus(`Validated ${rows.length} rows. Check, then Save.`);
    } catch (e) { setStatus('Validation error: ' + e.message); }
  }
  async function save() {
    setBusy(true); setStatus('Saving validated Plan records...');
    try { await uploadPlans(result.plans, result.fileName); await onSaved(); }
    catch (e) { setStatus(e.message); setBusy(false); }
  }
  return (
    <Modal title="Excel Upload" closeLabel="Cancel" onClose={onClose}>
      <button className="btn primary" type="button" onClick={onTemplate}>Download Excel Template</button>
      <section className="card">
        <h3>Choose Plan Workbook</h3>
        <div className="fields">
          <div><label htmlFor="planFile">Select Plan Excel File (.xlsx or .xls)</label>
            <input id="planFile" type="file" accept=".xlsx,.xls" onChange={e => { setFile(e.target.files[0] || null); setResult(null); setStatus('File selected. Click Read & Preview Excel.'); }} />
            <p className="hint">Ideal and Budgeted rows allowed.</p></div>
          <div className="info">Effective Date is read from the Excel file.</div>
        </div>
        <button className="btn" type="button" onClick={preview} disabled={busy}>Read &amp; Preview Excel</button>{' '}
        <button className="btn" type="button" onClick={save} disabled={!result || busy}>Save</button>
        <div className="status" role="status" aria-live="polite">{status}</div>
      </section>
      <section className="stats">
        {[['Rows read', 'total'], ['Ideal rows', 'ideal'], ['Budgeted rows', 'budgeted']].map(([label, k]) => <div className="stat" key={k}><span>{label}</span><strong>{result ? result[k] : '—'}</strong></div>)}
      </section>
      <section className="card">
        <h3>Plan Data Preview</h3>
        <div className="tablewrap"><table>
          <thead><tr>{PREVIEW.map(k => <th key={k}>{k}</th>)}</tr></thead>
          <tbody>{result ? result.first.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>) : <tr><td colSpan="6">Select a workbook and click Read &amp; Preview Excel.</td></tr>}</tbody>
        </table></div>
        <p className="hint">First 10 rows. Check, then Save.</p>
      </section>
    </Modal>
  );
}
