// Same rules and messages as the old mp-budget.html.
const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
const CATEGORIES = ['Trainees', 'AE / DS', 'OP', 'TL', 'GL', 'AM / DM', 'Mgr / Sr. Mgr', 'Expat + MD', 'DGM ~ GM', 'AVP ~ DMD'];
const UNITS = { HC: 'NOS', HW: 'MANDAYS', OT: 'MANHOUR' };
const TABLES = { budget: 'budget_plan_records', recruitment: 'recruitment_plan_records' };
const text = v => String(v ?? '').trim();

function planRow({ month, type, dept, employeeType, qty }) {
  const n = Number(qty);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !UNITS[type] || !text(dept) || !CATEGORIES.includes(employeeType)) fail('Invalid plan entry.');
  if (!Number.isInteger(n) || n < 0 || n > 1000000) fail('Enter a whole number from 0 to 1000000');
  return { key: [month, type, dept, employeeType].join('|'), planMonth: month, planType: type, departmentCode: dept, employeeType, unit: UNITS[type], qty: n, updatedAt: new Date().toISOString() };
}
function department(d = {}) {
  const [effective, code, amrutName, groupName, appName] = [d.effective, d.code, d.amrutName, d.groupName, d.appName].map(text);
  if (!effective || !code || !amrutName) fail('Effective Date, Dept Code and Department (AMRUT) are required.');
  return { key: code + '|' + effective, effective, code, amrutName, groupName, appName };
}
function mapping(m = {}) {
  const effective = text(m.effective), grade = text(m.grade).toUpperCase(), designation = text(m.designation), empType = text(m.empType).toUpperCase();
  if (!effective || !grade || !designation || !empType) fail('All four fields are required.');
  return { key: grade + '|' + effective, effective, grade, designation, empType };
}
// Old records may use other field names.
function readMapping(raw) {
  const pick = (...names) => { for (const n of names) if (raw[n] !== undefined && raw[n] !== null) return raw[n]; return ''; };
  return {
    effective: String(pick('effective', 'effectiveDate', 'EffectiveDate', 'asOnDate')).slice(0, 10),
    grade: String(pick('grade', 'gradeCode', 'GradeCode', 'Grade')),
    designation: String(pick('designation', 'Designation', 'designationAmrut', 'DesignationAMRUT')),
    empType: String(pick('empType', 'employeeType', 'EmployeeType', 'employeeTypeHCApp')),
    key: String(raw.key ?? ''), id: raw._rk,
  };
}
module.exports = { fail, TABLES, planRow, department, mapping, readMapping };
