const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
const TYPES = [['Trainee HC', 'Trainee'], ['OP HC', 'Type-3'], ['TL AE HC', 'AE/TL']];
const planKey = p => JSON.stringify([p.effectiveDate, String(p.department || '').trim().toUpperCase(), p.planType]);
const realDate = t => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;

function checkPlan(p) {
  if (!realDate(String(p.effectiveDate))) fail('Invalid Effective Date: ' + p.effectiveDate);
  if (!String(p.department || '').trim() || !['Ideal', 'Budgeted'].includes(p.planType) || !TYPES.some(t => t[1] === p.employeeType)) fail('Department or Plan Type invalid.');
  if (!Number.isInteger(p.planHC) || p.planHC < 0) fail('Plan HC must be a non-negative whole number.');
}
// One form row (same column names as the Excel file) -> three records.
function rowToPlans(row) {
  const planType = { ideal: 'Ideal', budgeted: 'Budgeted' }[String(row['Plan Type'] ?? '').trim().toLowerCase()];
  return TYPES.map(([column, employeeType]) => {
    const n = Number(row[column]);
    if (row[column] === '' || row[column] == null) fail(`Row 2: ${column} is blank.`);
    if (!Number.isInteger(n) || n < 0) fail(`Row 2: ${column} must be a non-negative whole number.`);
    const plan = { effectiveDate: String(row['Effective Date'] || ''), department: String(row.Department || '').trim(), planType, employeeType, planHC: n,
      base: row.Base ?? '', taktTimeSec: row['Takt Time Sec'] ?? '', totalCycleTimeSec: row['Total Cycle Time Sec'] ?? '', numberOfShifts: row['Number of Shifts'] ?? '' };
    checkPlan(plan);
    return plan;
  });
}
const month = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
function volumeRecord(r) {
  const [updateMonth, division, type, uom] = [r?.updateMonth, r?.division, r?.type, r?.uom].map(v => String(v || '').trim());
  if (!month(updateMonth) || !division || !type || !uom) fail('Update Month, Division, Type and UOM are required.');
  const months = r.months || {};
  if (!Object.keys(months).length) fail('Add at least one forecast month.');
  for (const [m, n] of Object.entries(months)) {
    if (!month(m) || m <= updateMonth) fail('Forecast months must be later than Update Month.');
    if (n !== null && (!Number.isSafeInteger(n) || n < 0)) fail('Quantities must be non-negative whole numbers.');
  }
  return { updateMonth, division, type, uom, months, key: [updateMonth, division.toUpperCase(), type.toUpperCase(), uom.toUpperCase()].join('|') };
}
module.exports = { fail, planKey, checkPlan, rowToPlans, volumeRecord };
