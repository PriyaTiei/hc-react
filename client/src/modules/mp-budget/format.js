export const GROUPS = [['Up to TL', ['Trainees', 'AE / DS', 'OP', 'TL']], ['Above TL', ['GL', 'AM / DM', 'Mgr / Sr. Mgr', 'Expat + MD', 'DGM ~ GM', 'AVP ~ DMD']]];
export const CATEGORIES = GROUPS.flatMap(g => g[1]);
export const BLANK = '(Blank)';
export const cell = v => (v === undefined || v === null || String(v).trim() === '') ? BLANK : String(v);
export const today = () => new Date().toISOString().slice(0, 10);
export const monthLabel = m => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const shortMonth = m => { const [y, n] = m.split('-').map(Number); return new Date(y, n - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }).replace(' ', '-'); };
export const deptLabel = d => d.appName || d.amrutName || d.code;
// Latest record per code, effective today or earlier, not Inactive.
export function currentDepartments(rows) {
  const t = today(), by = new Map();
  for (const d of rows) {
    if (d.effective && d.effective > t) continue;
    const c = by.get(d.code);
    if (!c || (d.effective || '') > (c.effective || '')) by.set(d.code, d);
  }
  return [...by.values()].filter(d => d.status !== 'Inactive').sort((a, b) => a.code.localeCompare(b.code));
}
