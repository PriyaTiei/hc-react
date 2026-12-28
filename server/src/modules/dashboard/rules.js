// Same calculations as the old dashboard_fixed.html. No database code here.
const { employeeType, normalizeDate, monthRange } = require('../../shared/rules/headcount');
const CATEGORIES = ['Trainee', 'Type-3', 'AE/TL'];
const text = v => String(v ?? '').trim();
const squash = v => text(v).replace(/\s+/g, ' ').toUpperCase();
const low = v => String(v ?? '').toLowerCase();

const addDays = (date, days) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const isBank = r => text(r.Backup).toLowerCase() === 'yes';
const inFilter = (r, dept, type) => (dept === 'All' || text(r.Department) === dept) && (type === 'All' || employeeType(r) === type);
const snapshotDates = employees => [...new Set(employees.map(r => String(r.asOnDate ?? '')).filter(Boolean))].sort().reverse();

function meta(employees, plans) {
  const departments = [...new Set([...employees.map(r => text(r.Department)), ...plans.map(p => text(p.department))].filter(Boolean))].sort();
  const months = [...new Set([...snapshotDates(employees).map(d => d.slice(0, 7)), ...plans.map(p => normalizeDate(p.effectiveDate).slice(0, 7))].filter(x => /^\d{4}-\d{2}$/.test(x)))].sort();
  return { dates: snapshotDates(employees), departments, months: months.length ? monthRange(months[0], months[months.length - 1]) : [] };
}

function overview(employees, plans, { date, planType, type, dept, days }) {
  const planFor = (name, category) => {
    const choices = plans.filter(p => squash(p.department) === squash(name) && text(p.planType).toLowerCase() === planType.toLowerCase() &&
      text(p.employeeType).toLowerCase() === category.toLowerCase() && normalizeDate(p.effectiveDate) && normalizeDate(p.effectiveDate) <= date);
    choices.sort((a, b) => normalizeDate(b.effectiveDate).localeCompare(normalizeDate(a.effectiveDate)));
    return choices.length ? Number(choices[0].planHC) : null;
  };
  const end = addDays(date, days);
  const relieving = r => { const leave = normalizeDate(r.LeavingDate); return !!leave && leave > date && leave <= end; };
  const dated = employees.filter(r => String(r.asOnDate) === date);
  const matched = dated.filter(r => inFilter(r, dept, type));
  const names = new Set(matched.map(r => text(r.Department) || '(Unassigned)'));
  for (const p of plans) if (normalizeDate(p.effectiveDate) <= date && (dept === 'All' || text(p.department) === dept) && text(p.planType).toLowerCase() === planType.toLowerCase()) names.add(text(p.department));
  const rows = [...names].sort((a, b) => a.localeCompare(b)).map(name => {
    const records = matched.filter(r => (text(r.Department) || '(Unassigned)') === name);
    const amounts = (type === 'All' ? CATEGORIES : [type]).map(c => planFor(name, c));
    const hasPlan = plans.some(p => text(p.department).toUpperCase() === name.toUpperCase() && low(p.planType) === planType.toLowerCase() && normalizeDate(p.effectiveDate) <= date);
    const people = dated.filter(r => text(r.Department) === name);
    return {
      name, actual: records.length, plan: hasPlan ? amounts.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0) : null,
      relieving: records.filter(relieving).length, bank: records.filter(isBank).length,
      breakdown: type === 'All' ? CATEGORIES.map(c => ({ type: c, actual: people.filter(e => employeeType(e) === c).length, plan: planFor(name, c) })) : null,
    };
  });
  rows.sort((a, b) => (a.plan === null) - (b.plan === null) || a.name.localeCompare(b.name));
  const planned = rows.filter(r => r.plan !== null);
  const totalPlan = planned.length ? planned.reduce((n, r) => n + r.plan, 0) : null;
  const planActual = planned.reduce((n, r) => n + r.actual, 0);
  const previousDate = [...new Set(employees.map(r => String(r.asOnDate ?? '')))].filter(d => d < date && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1) || null;
  const eligible = new Set(planned.map(r => r.name));
  const previousActual = previousDate && employees.filter(r => r.asOnDate === previousDate && inFilter(r, dept, type) && eligible.has(text(r.Department))).length;
  return {
    rows, totalPlan, planActual, variance: totalPlan === null ? null : planActual - totalPlan, previousDate, previousActual,
    matched: matched.length, relieving: matched.filter(relieving).length, bank: matched.filter(isBank).length,
  };
}

function monthly(employees, plans, { from, to, planType, type, dept }) {
  const months = monthRange(from, to);
  const last = new Map();
  for (const r of employees) {
    const date = String(r.asOnDate ?? '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && (!last.has(date.slice(0, 7)) || date > last.get(date.slice(0, 7)))) last.set(date.slice(0, 7), date);
  }
  const planTotal = (name, date) => {
    const mine = plans.filter(p => text(p.department).toUpperCase() === name.toUpperCase() && low(p.planType) === planType.toLowerCase() && normalizeDate(p.effectiveDate) <= date);
    if (!mine.length) return null;
    return (type === 'All' ? CATEGORIES : [type]).reduce((sum, c) => {
      const choices = mine.filter(p => low(p.employeeType) === c.toLowerCase()).sort((a, b) => normalizeDate(b.effectiveDate).localeCompare(normalizeDate(a.effectiveDate)));
      return sum + (choices.length ? Number(choices[0].planHC) || 0 : 0);
    }, 0);
  };
  const names = [...new Set(plans.map(p => text(p.department)).filter(Boolean))].sort().filter(d => dept === 'All' || d === dept);
  const rows = names.map(name => ({ name, cells: months.map(month => {
    const date = last.get(month);
    if (!date) return { date: null, plan: null, actual: null };
    const plan = planTotal(name, date);
    if (plan === null) return { date, plan: null, actual: null };
    return { date, plan, actual: employees.filter(r => r.asOnDate === date && text(r.Department) === name && (type === 'All' || employeeType(r) === type)).length };
  }) })).filter(r => r.cells.some(c => c.plan !== null));
  const totals = months.map((m, i) => {
    const have = rows.map(r => r.cells[i]).filter(c => c.plan !== null);
    return { plan: have.length ? have.reduce((n, c) => n + c.plan, 0) : null, actual: have.length ? have.reduce((n, c) => n + c.actual, 0) : null };
  });
  return { months, rows, totals };
}

const REPORT_COLUMNS = [['EmpID', 'Employee Number'], ['EmpName', 'Name'], ['DeptID', 'Department Code'], ['Department', 'Department Name'], ['MgrEmpID', 'Manager ID'], ['MgrEmpName', 'Manager Name'], ['DateOfJoining', 'Date of Joining'], ['LeavingDate', 'Leaving Date'], ['ActualLeavingDate', 'Actual Leaving Date']];
function report(employees, { mode, month, asOn, dept, type, q }) {
  let source;
  if (mode === 'left') {
    const byId = new Map();
    for (const r of employees) if (normalizeDate(r.ActualLeavingDate) && !byId.has(text(r.EmpID))) byId.set(text(r.EmpID), r);
    source = [...byId.values()];
  } else source = employees.filter(r => String(r.asOnDate) === asOn);
  const find = q.trim().toLowerCase();
  return source.filter(r => {
    if (!inFilter(r, dept, type)) return false;
    if (find && !`${r.EmpID ?? ''} ${r.EmpName ?? ''}`.toLowerCase().includes(find)) return false;
    if (mode === 'left') return !month || normalizeDate(r.ActualLeavingDate).startsWith(month);
    if (mode === 'scheduled') return !!normalizeDate(r.LeavingDate) && (!month || normalizeDate(r.LeavingDate).startsWith(month));
    if (mode === 'available') return !normalizeDate(r.ActualLeavingDate);
    return true;
  }).map(r => Object.fromEntries(REPORT_COLUMNS.map(([key, label]) =>
    [label, key.includes('Date') ? normalizeDate(r[key]) || String(r[key] ?? '') : String(r[key] ?? '')])));
}
module.exports = { meta, overview, monthly, report };
