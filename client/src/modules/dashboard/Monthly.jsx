import { useEffect, useState } from 'react';
import { getMonthly } from './dashboardService.js';
import { TYPES, monthName, exportExcel } from './format.js';
import LineChart from './LineChart.jsx';

// Loads monthly figures whenever its own filters change.
function useMonthly(meta) {
  const [f, setF] = useState({ from: meta.months[0] || '', to: meta.months.at(-1) || '', planType: 'Ideal', type: 'All', dept: 'All' });
  const [data, setData] = useState({ months: [], rows: [], totals: [] });
  useEffect(() => {
    let current = true;
    getMonthly(f).then(d => { if (current) setData(d); }).catch(e => window.alert(e.message));
    return () => { current = false; };
  }, [f]);
  return [f, setF, data];
}
function Controls({ meta, f, setF }) {
  const select = (label, key, options) => (
    <div><label>{label}<select value={f[key]} onChange={e => { const v = e.target.value; setF(x => ({ ...x, [key]: v })); }}>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select></label></div>
  );
  const months = meta.months.map(m => [m, monthName(m)]);
  return (
    <div className="report-controls five">
      {select('From Month-Year', 'from', months)}
      {select('To Month-Year', 'to', months)}
      {select('Plan Type', 'planType', [['Ideal', 'Ideal'], ['Budgeted', 'Budgeted']])}
      {select('Employee Type', 'type', TYPES.map(t => [t, t]))}
      {select('Department', 'dept', [['All', 'All Departments'], ...meta.departments.map(d => [d, d])])}
    </div>
  );
}
export default function Monthly({ meta }) {
  const [f, setF, data] = useMonthly(meta);
  const [lf, setLf, line] = useMonthly(meta);
  function download() {
    const row = (name, cells) => Object.fromEntries([['Department', name], ...cells.flatMap((c, i) => [[data.months[i] + ' Plan', c.plan ?? ''], [data.months[i] + ' Actual', c.actual ?? '']])]);
    exportExcel([...data.rows.map(r => row(r.name, r.cells)), row('Total', data.totals)], 'Headcount_Monthly_Trend.xlsx');
  }
  return (<>
    <section className="panel">
      <div className="section-head monthly-head"><h3>Department-wise Monthly Plan vs Actual</h3><button className="action" type="button" onClick={download}>Excel Export</button></div>
      <Controls meta={meta} f={f} setF={setF} />
      <p className="note">Latest data of each month vs the plan on that date.</p>
      <div className="matrix"><table>
        <thead><tr><th className="dept-col">Department</th>{data.months.flatMap(m => ['Plan', 'Actual'].map(k => <th key={m + k} className={k === 'Plan' ? 'plan-col' : 'actual-col'}>{monthName(m)}<br />{k}</th>))}</tr></thead>
        <tbody>
          {data.rows.map(r => <tr key={r.name}><td>{r.name}</td>{r.cells.flatMap((c, i) => [
            <td key={i + 'p'} className={c.plan === null ? 'na' : 'plan-col'}>{c.plan ?? '—'}</td>,
            <td key={i + 'a'} className={c.actual === null ? 'na' : c.actual <= c.plan ? 'good' : 'over'}
              title={c.actual === null ? undefined : `${r.name}\nMonth: ${data.months[i]}\nActual As-On: ${c.date}\nPlan Effective: department-specific latest date on/before ${c.date}\nPlan: ${c.plan}\nActual: ${c.actual}\nVariance: ${c.actual - c.plan}`}>{c.actual ?? '—'}</td>,
          ])}</tr>)}
          <tr className="total"><td>Total</td>{data.totals.flatMap((c, i) => [<td key={i + 'p'}>{c.plan ?? '—'}</td>, <td key={i + 'a'}>{c.actual ?? '—'}</td>])}</tr>
        </tbody>
      </table></div>
    </section>
    <section className="panel">
      <h3>Month-on-Month Plan vs Actual</h3>
      <Controls meta={meta} f={lf} setF={setLf} />
      <div style={{ overflowX: 'auto' }}><LineChart months={line.months} totals={line.totals} /></div>
    </section>
  </>);
}
