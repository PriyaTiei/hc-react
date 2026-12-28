// Rules used by more than one screen.
const text = v => String(v ?? '').trim();
function employeeType(r) {
  const d = text(r.Designation).toUpperCase().replace(/\s+/g, '');
  if (d === 'TRAINEE') return 'Trainee';
  if (d === 'TYPE-3' || d === 'TYPE3') return 'Type-3';
  return ['AE', 'TL', 'AE/TL', 'TL/AE'].includes(d) ? 'AE/TL' : 'Other';
}
function normalizeDate(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number') return new Date(Date.UTC(1899, 11, 30) + value * 86400000).toISOString().slice(0, 10);
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3})[\s/-]+(\d{4})$/);
  const month = m && ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].indexOf(m[2].toUpperCase()) + 1;
  if (!month) return '';
  const d = new Date(Date.UTC(+m[3], month - 1, +m[1]));
  return d.getUTCFullYear() === +m[3] && d.getUTCMonth() === month - 1 && d.getUTCDate() === +m[1] ? d.toISOString().slice(0, 10) : '';
}
function monthRange(from, to) {
  if (!from || !to || from > to) return [];
  let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number), out = [];
  while ((y < ty || (y === ty && m <= tm)) && out.length < 240) { out.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } }
  return out;
}
module.exports = { employeeType, normalizeDate, monthRange };
