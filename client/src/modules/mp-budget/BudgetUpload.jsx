import { useState } from 'react';
import { loadExcel } from '../../services/excel.js';
import { post } from './mpBudgetService.js';
import { CATEGORIES, monthLabel } from './format.js';

const label = v => String(v ?? '').trim().toUpperCase().replace(/\s+/g, '').replace(/[~–—]/g, '-');

// Reads the matrix sheet: department codes in row 1, employee categories in column A.
function readMatrix(matrix, departments) {
  const resolve = value => {
    if (departments.some(d => d.code === value)) return value;
    if (!/^\d+$/.test(value)) return null;
    const m = departments.filter(d => /^\d+$/.test(d.code) && Number(d.code) === Number(value));
    return m.length === 1 ? m[0].code : null;
  };
  if (matrix.length < 2) throw Error('Expected a header row and employee-category rows.');
  if (!['DEPT.CODE', 'DEPTCODE', 'DEPARTMENTCODE'].includes(label(matrix[0][0]))) throw Error('Cell A1 must contain Dept. Code.');
  const columns = [];
  for (let col = 1; col < matrix[0].length; col++) {
    const value = String(matrix[0][col] ?? '').trim();
    if (!value) continue;
    const code = resolve(value);
    if (!code) throw Error(`Unknown or inactive department code in column ${col + 1}: ${value}`);
    if (columns.some(d => d.code === code)) throw Error('Duplicate department code: ' + code);
    columns.push({ col, code });
  }
  if (!columns.length) throw Error('No department codes found in row 1.');
  const entries = [], seen = new Set();
  for (let r = 1; r < matrix.length; r++) {
    const name = String(matrix[r][0] ?? '').trim();
    if (!name) {
      if (matrix[r].some((v, c) => c > 0 && String(v).trim())) throw Error(`Missing employee category in row ${r + 1}.`);
      continue;
    }
    const category = CATEGORIES.find(c => label(c) === label(name));
    if (!category) throw Error(`Unknown employee category in row ${r + 1}: ${name}`);
    if (seen.has(category)) throw Error('Duplicate employee category: ' + category);
    seen.add(category);
    for (const { col, code } of columns) {
      const raw = matrix[r][col];
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      const qty = Number(String(raw).replace(/,/g, ''));
      if (!Number.isInteger(qty) || qty < 0 || qty > 1000000) throw Error(`Invalid quantity at row ${r + 1}, column ${col + 1}.`);
      entries.push({ dept: code, employeeType: category, qty });
    }
  }
  if (!entries.length) throw Error('No quantities found in the worksheet.');
  return entries;
}

export default function BudgetUpload({ month, kind, departments, dialog, onClose, onSaved }) {
  const [file, setFile] = useState(null);
  async function sample() {
    if (!departments.length) return dialog('Department Master required', 'Add or import Department Master records before downloading the template.');
    const XLSX = await loadExcel();
    const sheet = XLSX.utils.aoa_to_sheet([['Dept. Code', ...departments.map(d => d.code)], ...CATEGORIES.map(c => [c, ...departments.map(() => '')])]);
    sheet['!cols'] = [{ wch: 22 }, ...departments.map(() => ({ wch: 11 }))];
    departments.forEach((d, j) => { sheet[XLSX.utils.encode_cell({ r: 0, c: j + 1 })] = { t: 's', v: d.code }; });
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Budget Plan');
    XLSX.writeFile(book, `Budget_${kind}_${month}_Sample.xlsx`);
  }
  async function upload() {
    onClose();
    try {
      if (!departments.length) throw Error('Department Master is empty. Import departments first.');
      const XLSX = await loadExcel();
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const matrix = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1, defval: '', raw: false, blankrows: false });
      const entries = readMatrix(matrix, departments);
      if (!window.confirm(`Import ${entries.length} ${kind} Plan values for ${monthLabel(month)}? Matching values will be updated; other months remain unchanged.`)) return;
      await post('/plans/upload', { month, type: kind, entries, fileName: file.name });
      await onSaved();
      dialog('Upload complete', `${entries.length} values saved for ${monthLabel(month)} (${kind} Plan).`);
    } catch (e) { dialog('Upload rejected', e.message); }
  }
  return (
    <div className="modal" role="dialog" aria-modal="true"><div className="modal-box" style={{ maxWidth: 520 }}>
      <h2>Budget Plan Excel Upload</h2>
      <p>Plan Type: {kind} Plan | Month: {monthLabel(month)}</p>
      <p>Row 1: department codes. Column A: categories.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, alignItems: 'center', margin: '15px 0' }}>
        <button type="button" className="btn" onClick={sample}>Download Sample Format</button>
        <label className="btn">Choose Excel File<input type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={e => setFile(e.target.files[0] || null)} /></label>
      </div>
      <p>{file ? file.name : 'No file selected'}</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 18 }}>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" disabled={!file} onClick={upload}>Upload</button>
      </div>
    </div></div>
  );
}
