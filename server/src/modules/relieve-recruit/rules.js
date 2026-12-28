// Same calculations as the old trend.html. No database code here.
const { normalizeDate, employeeType, monthRange } = require('../../shared/rules/headcount');
const BELOW = ['Trainees', 'AE / DS', 'OP', 'TL'], ABOVE = ['GL', 'AM / DM', 'Mgr / Sr. Mgr', 'Expat + MD', 'DGM ~ GM', 'AVP ~ DMD'];
const MAP = { Trainee: ['Trainees'], 'Type-3': ['OP'], 'AE/TL': ['AE / DS', 'TL'] };
const text = v => String(v ?? '').trim();
const isMonth = m => /^\d{4}-\d{2}$/.test(m);
const has = v => v !== null && v !== undefined && v !== '';
const unique = a => [...new Set(a)].sort();

function meta(employees, plans, budget, volumes) {
  const departments = unique([...employees.map(r => text(r.Department)), ...plans.map(p => text(p.department))].filter(Boolean));
  const valid = unique([...employees.map(r => String(r.asOnDate ?? '').slice(0, 7)), ...plans.map(p => normalizeDate(p.effectiveDate).slice(0, 7)),
    ...employees.map(r => normalizeDate(r.LeavingDate).slice(0, 7))].filter(isMonth));
  const d = new Date();
  const first = valid[0] || d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  // Month lists depend on the Relieving Basis.
  const listFor = key => {
    const dates = employees.map(r => normalizeDate(r[key])).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    return dates.length ? monthRange(first, dates[dates.length - 1].slice(0, 7)) : [];
  };
  const volMonths = unique([...budget.map(r => r.planMonth), ...volumes.flatMap(r => Object.keys(r.months || {}))].filter(isMonth));
  let vbFrom = '', vbTo = '';
  if (volMonths.length) {
    const inBudget = new Set(budget.filter(r => r.planType === 'HC' && BELOW.includes(r.employeeType)).map(r => r.planMonth));
    const inVolume = new Set(volumes.flatMap(r => Object.entries(r.months || {}).filter(([, v]) => has(v)).map(([m]) => m)));
    vbTo = volMonths.filter(m => inBudget.has(m) && inVolume.has(m)).at(-1) || volMonths.at(-1);
    vbFrom = volMonths[Math.max(0, volMonths.indexOf(vbTo) - 5)];
  }
  return {
    departments, months: { actual: listFor('ActualLeavingDate'), scheduled: listFor('LeavingDate') }, volMonths, vbFrom, vbTo,
    divisions: unique(volumes.map(r => text(r.division)).filter(Boolean)),
    budgetCodes: unique(budget.map(r => String(r.departmentCode || '')).filter(Boolean)),
  };
}

function relieving(employees, recruit, departments, { from, to, dept, type, basis }) {
  const key = basis === 'actual' ? 'ActualLeavingDate' : 'LeavingDate';
  const exits = new Map();
  for (const r of employees) {
    if (!((dept === 'All' || text(r.Department) === dept) && (type === 'All' || employeeType(r) === type))) continue;
    const date = normalizeDate(r[key]), id = text(r.EmpID);
    if (date && id && (!exits.has(id) || date < exits.get(id))) exits.set(id, date);
  }
  const codes = new Set(departments.filter(d => [d.appName, d.amrutName, d.code].some(n => text(n).toUpperCase() === dept.toUpperCase())).map(d => d.code));
  const dates = [...exits.values()];
  return monthRange(from, to).map(m => ({
    month: m,
    relieving: dates.filter(d => d.startsWith(m)).length,
    recruitment: recruit.filter(r => r.planMonth === m && r.planType === 'HC' && (dept === 'All' || codes.has(r.departmentCode)) && (type === 'All' || (MAP[type] || []).includes(r.employeeType)))
      .reduce((n, r) => n + Number(r.qty || 0), 0),
  }));
}

function volumeBudget(volumes, budget, { from, to, division, plan, group, type, dept }) {
  const types = type === 'All' ? (group === 'above' ? ABOVE : BELOW) : [type];
  return monthRange(from, to).slice(0, 120).map(m => {
    const latest = new Map();
    for (const r of volumes) {
      if (division !== 'All' && text(r.division) !== division) continue;
      const n = r.months?.[m], qty = Number(n);
      if (!has(n) || !Number.isFinite(qty) || qty < 0) continue;
      const d = { division: r.division, type: String(r.type || 'Unknown'), uom: text(r.uom), qty, updateMonth: r.updateMonth };
      if (d.updateMonth > m) continue;
      const k = [d.division, d.type, d.uom].join('|');
      if (!latest.has(k) || d.updateMonth > latest.get(k).updateMonth) latest.set(k, d);
    }
    const stack = new Map();
    for (const d of latest.values()) { const k = d.division + ' + ' + d.type; stack.set(k, (stack.get(k) || 0) + d.qty); }
    const rows = budget.filter(r => r.planMonth === m && r.planType === plan && (dept === 'All' || r.departmentCode === dept) && types.includes(r.employeeType));
    const byType = new Map();
    rows.forEach(r => byType.set(r.employeeType, (byType.get(r.employeeType) || 0) + Number(r.qty || 0)));
    const sum = map => [...map.values()].reduce((a, v) => a + v, 0);
    return { month: m, volume: latest.size ? sum(stack) : null, budget: rows.length ? sum(byType) : null, stack: [...stack], byType: [...byType], details: [...latest.values()] };
  });
}
module.exports = { meta, relieving, volumeBudget };
