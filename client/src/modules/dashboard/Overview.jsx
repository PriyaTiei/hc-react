import SearchPicker from '../../components/SearchPicker.jsx';
import { TYPES, formatDate } from './format.js';
import Kpis from './Kpis.jsx';
import Donut from './Donut.jsx';
import DeptTable from './DeptTable.jsx';
import DeptChart from './DeptChart.jsx';

export default function Overview({ meta, filters, setFilters, result }) {
  const set = (key, value) => setFilters(f => ({ ...f, [key]: value }));
  const select = (id, label, key, options, asNumber) => (
    <div><label htmlFor={id}>{label}</label>
      <select id={id} value={filters[key]} onChange={e => set(key, asNumber ? Number(e.target.value) : e.target.value)}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select></div>
  );
  return (<>
    <section className="panel">
      <h3>Dashboard Filters</h3>
      <div className="filters">
        {select('date', 'Actual As-On Date', 'date', meta.dates.map(d => [d, formatDate(d)]))}
        {select('planType', 'Plan Type', 'planType', [['Budgeted', 'Budgeted'], ['Ideal', 'Ideal']])}
        <div><label>Department</label><SearchPicker value={filters.dept} options={meta.departments} onPick={v => set('dept', v)}
          id={{ button: 'deptPicker', search: 'deptSearch' }} classes={{ combo: 'dept-combo', button: 'dept-trigger', popup: 'dept-popup', options: 'dept-options' }} /></div>
        {select('type', 'Employee Type', 'type', TYPES.map(t => [t, t]))}
        {select('relievingDays', 'Relieving Window', 'days', [15, 30, 45, 60, 75, 90].map(n => [n, `Next ${n} Days`]), true)}
      </div>
    </section>
    <div className="summary-row"><Kpis result={result} /><Donut rows={result?.data.rows || []} /></div>
    <DeptTable meta={meta} result={result} />
    <DeptChart result={result} />
  </>);
}
