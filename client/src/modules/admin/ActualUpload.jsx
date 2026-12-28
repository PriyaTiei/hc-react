import { useRef, useState } from 'react';
import { loadExcel } from '../../services/excel.js';
import { saveSnapshot } from './actualUploadService.js';
import css from './ActualUpload.module.css';

const REQUIRED = ['EmpID', 'EmpName', 'Designation', 'Department', 'DeptID'];
const COLUMNS = [...REQUIRED, 'Backup'];

// Excel date cells -> 'yyyy-mm-dd' (adding 12 hours rounds to the nearest day).
const plainDates = record => Object.fromEntries(Object.entries(record).map(([k, v]) => {
  if (!(v instanceof Date) || isNaN(v)) return [k, v];
  const d = new Date(v.getTime() + 43200000);
  return [k, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`];
}));

export default function ActualUpload() {
  const [date, setDate] = useState('');
  const [file, setFile] = useState(null);
  const [pending, setPending] = useState(null); // validated data waiting for Save
  const [shown, setShown] = useState(null);     // what the preview displays
  const [status, setStatus] = useState('No file selected. Nothing saved.');
  const [busy, setBusy] = useState(false);
  const latestChoice = useRef(0);

  function reset() { latestChoice.current++; setPending(null); setShown(null); }

  async function preview() {
    reset();
    const choice = latestChoice.current;
    if (!date) return setStatus('Please select As-On Date.');
    if (!file) return setStatus('Please select Employee Excel file.');
    if (!/\.(xlsx|xls)$/i.test(file.name)) return setStatus('Choose an .xlsx or .xls file.');
    try {
      const XLSX = await loadExcel();
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      if (!wb.SheetNames.includes('Database')) throw Error('Database worksheet not found.');
      const records = XLSX.utils.sheet_to_json(wb.Sheets.Database, { defval: '' });
      if (!records.length) throw Error('No employee records found.');
      const missing = REQUIRED.filter(k => !Object.keys(records[0]).includes(k));
      if (missing.length) throw Error('Missing columns: ' + missing.join(', '));
      const ids = new Set();
      records.forEach((r, i) => {
        for (const k of REQUIRED) if (!String(r[k] ?? '').trim()) throw Error('Row ' + (i + 2) + ': ' + k + ' is blank.');
        const id = String(r.EmpID).trim();
        if (ids.has(id)) throw Error('Duplicate EmpID: ' + id);
        ids.add(id);
      });
      if (choice !== latestChoice.current) return; // date or file changed meanwhile
      setShown({
        count: records.length, date, rows: records.slice(0, 10),
        departments: new Set(records.map(r => String(r.Department).trim())).size,
      });
      setPending({ date, fileName: file.name, records: records.map(plainDates) });
      setStatus('Validated ' + records.length + ' employee records for ' + date + '. Check, then Save.');
    } catch (e) { setStatus('Validation error: ' + e.message); }
  }

  async function save() {
    if (!pending) return;
    setBusy(true); setStatus('Saving employee snapshot...');
    try {
      const { saved } = await saveSnapshot(pending.date, pending.records, pending.fileName);
      setStatus('Employee snapshot saved successfully!\nAs-On Date: ' + pending.date + '\nRecords saved: ' + saved);
      setPending(null);
    } catch (e) { setStatus('Upload rejected: ' + e.message); }
    setBusy(false);
  }

  return (
    <div className={css.page}>
      <section className={css.card}>
        <h3>Choose Employee Workbook</h3>
        <div className={css.fields}>
          <div>
            <label htmlFor="asOnDate">Actual As-On Date</label>
            <input type="date" id="asOnDate" value={date} disabled={busy} onChange={e => { setDate(e.target.value); reset(); }} />
            <p className={css.hint}>Date of this employee data.</p>
          </div>
          <div>
            <label htmlFor="excelFile">Select Employee Excel File</label>
            <input type="file" id="excelFile" accept=".xlsx,.xls" disabled={busy} onChange={e => { setFile(e.target.files[0] || null); reset(); }} />
            <p className={css.hint}>Sheet name: Database.</p>
          </div>
        </div>
        <button className={css.btn} type="button" onClick={preview} disabled={busy}>Read &amp; Preview Excel</button>{' '}
        <button className={css.btn} type="button" onClick={save} disabled={!pending || busy}>Save</button>
        <div className={css.status} role="status" aria-live="polite">{status}</div>
      </section>
      <section className={css.stats}>
        <div className={css.stat}><span>Employee records</span><strong>{shown ? shown.count.toLocaleString() : '—'}</strong></div>
        <div className={css.stat}><span>Departments</span><strong>{shown ? shown.departments : '—'}</strong></div>
        <div className={css.stat}><span>As-On Date</span><strong style={{ fontSize: 20 }}>{shown ? shown.date : '—'}</strong></div>
      </section>
      <section className={css.card}>
        <h3>Employee Data Preview</h3>
        <div className={css.tablewrap}>
          <table>
            <thead><tr>{COLUMNS.map(k => <th key={k}>{k}</th>)}</tr></thead>
            <tbody>
              {shown
                ? shown.rows.map((r, i) => <tr key={i}>{COLUMNS.map(k => <td key={k}>{String(r[k] ?? '')}</td>)}</tr>)
                : <tr><td colSpan="6">Select a workbook and click Read &amp; Preview Excel.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className={css.hint}>First 10 rows. Check, then Save.</p>
      </section>
    </div>
  );
}
