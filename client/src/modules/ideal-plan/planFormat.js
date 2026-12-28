// Reading Excel values and checking them (same messages as the old screen).
export const FIELDS = ['Effective Date', 'Department', 'Base', 'Takt Time Sec', 'Total Cycle Time Sec', 'Number of Shifts', 'Plan Type', 'Trainee HC', 'OP HC', 'TL AE HC'];
export const PREVIEW = ['Effective Date', 'Department', 'Plan Type', 'Trainee HC', 'OP HC', 'TL AE HC'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const two = n => String(n).padStart(2, '0');

export function isoDate(v, XLSX) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${two(v.getMonth() + 1)}-${two(v.getDate())}`;
  if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); if (d) return `${d.y}-${two(d.m)}-${two(d.d)}`; }
  const t = String(v ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const match = t.match(/^(\d{1,2})[-/]([A-Za-z]{3}|\d{1,2})[-/](\d{2}|\d{4})$/);
  if (match) {
    const m = /^\d+$/.test(match[2]) ? Number(match[2]) : MONTHS.indexOf(match[2].toLowerCase()) + 1;
    const y = match[3].length === 2 ? 2000 + Number(match[3]) : Number(match[3]);
    const day = Number(match[1]), dt = new Date(Date.UTC(y, m - 1, day));
    if (m >= 1 && m <= 12 && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day) return `${y}-${two(m)}-${two(day)}`;
  }
  throw Error('Invalid Effective Date: ' + t);
}
export function validatePlanRows(rows, XLSX) {
  const missing = PREVIEW.filter(k => !Object.keys(rows[0] || {}).includes(k));
  if (missing.length) throw Error('Missing columns: ' + missing.join(', '));
  const seen = new Set(), output = [];
  rows.forEach((r, i) => {
    const row = i + 2, effectiveDate = isoDate(r['Effective Date'], XLSX);
    const department = String(r.Department ?? '').trim();
    const planType = { ideal: 'Ideal', budgeted: 'Budgeted' }[String(r['Plan Type'] ?? '').trim().toLowerCase()];
    if (!department || !planType) throw Error(`Row ${row}: Department or Plan Type invalid.`);
    const key = JSON.stringify([effectiveDate, department.toUpperCase(), planType]);
    if (seen.has(key)) throw Error(`Row ${row}: duplicate Effective Date + Department + Plan Type.`);
    seen.add(key);
    const details = { base: r.Base ?? '', taktTimeSec: r['Takt Time Sec'] ?? '', totalCycleTimeSec: r['Total Cycle Time Sec'] ?? '', numberOfShifts: r['Number of Shifts'] ?? '' };
    for (const [column, employeeType] of [['Trainee HC', 'Trainee'], ['OP HC', 'Type-3'], ['TL AE HC', 'AE/TL']]) {
      const v = r[column];
      if (v === '' || v === null || v === undefined) throw Error(`Row ${row}: ${column} is blank.`);
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) throw Error(`Row ${row}: ${column} must be a non-negative whole number.`);
      output.push({ effectiveDate, department, planType, employeeType, planHC: n, ...details });
    }
  });
  return output;
}
export function monthKey(value, XLSX) {
  if (value instanceof Date && !isNaN(value)) return value.getFullYear() + '-' + two(value.getMonth() + 1);
  if (typeof value === 'number') { const d = XLSX.SSF.parse_date_code(value); if (d) return d.y + '-' + two(d.m); }
  const text = String(value ?? '').trim();
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(text)) return text;
  const m = text.match(/^([A-Za-z]{3})[- /](\d{2}|\d{4})$/);
  const i = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  return i >= 0 ? (m[2].length === 2 ? '20' + m[2] : m[2]) + '-' + two(i + 1) : null;
}
export const monthLabel = m => { const [y, n] = m.split('-').map(Number); return new Date(y, n - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }).replace(' ', '-'); };
export const monthFromNow = i => { const d = new Date(), m = new Date(d.getFullYear(), d.getMonth() + i, 1); return m.getFullYear() + '-' + two(m.getMonth() + 1); };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
