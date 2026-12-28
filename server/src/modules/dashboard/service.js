const repo = require('./repository');
const rules = require('./rules');
const both = () => Promise.all([repo.employees(), repo.plans()]);
const pick = (value, allowed) => allowed.includes(value) ? value : allowed[0];
const filters = q => ({ dept: String(q.dept || 'All'), type: pick(q.type, ['All', 'Trainee', 'Type-3', 'AE/TL']), planType: pick(q.planType, ['Budgeted', 'Ideal']) });
const badRequest = m => { throw Object.assign(new Error(m), { status: 400 }); };

exports.meta = async () => rules.meta(...await both());
exports.overview = async q => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(q.date)) badRequest('Invalid As-On Date.');
  return rules.overview(...await both(), { ...filters(q), date: q.date, days: pick(Number(q.days), [15, 30, 45, 60, 75, 90]) });
};
exports.monthly = async q => rules.monthly(...await both(), { ...filters(q), from: String(q.from || ''), to: String(q.to || '') });
exports.report = async q => rules.report(await repo.employees(), { ...filters(q), mode: String(q.mode || 'available'), month: String(q.month || ''), asOn: String(q.asOn || ''), q: String(q.q || '') });
