import { useState } from 'react';
import { getRelieving } from './relieveRecruitService.js';
import { Select, Actions, useData, number, exportExcel } from './common.jsx';

const SERIES = [['relieving', 'Relieving HC', '#49c4a5'], ['recruitment', 'Recruitment HC', '#4d9de0']];
export default function Relieving({ meta, onError }) {
  const [f, setF] = useState({ basis: 'actual', from: meta.months.actual[0] || '', to: meta.months.actual.at(-1) || '', dept: 'All', type: 'All' });
  const [chart, setChart] = useState(true);
  const rows = useData(getRelieving, f, onError);
  const months = meta.months[f.basis];
  const set = key => v => setF(x => ({ ...x, [key]: v }));
  function changeBasis(basis) {
    const list = meta.months[basis];
    setF(x => {
      let from = list.includes(x.from) ? x.from : list[0] || '';
      const to = list.includes(x.to) ? x.to : list.at(-1) || '';
      if (from > to) from = list[0] || '';
      return { ...x, basis, from, to };
    });
  }
  const max = Math.max(1, ...rows.flatMap(r => [r.relieving, r.recruitment]));
  const monthOptions = months.map(m => [m, m]);
  return (
    <section className="panel">
      <div className="section-head"><h3>MoM Relieve vs Recruit</h3>
        <Actions chart={chart} setChart={setChart} onExport={() => exportExcel(rows.map(r => ({ Month: r.month, 'Relieving HC': r.relieving, 'Recruitment HC': r.recruitment })), 'Headcount_Relieving_Trend.xlsx')} /></div>
      <div className="report-controls five">
        <Select id="relFrom" label="From Month-Year" value={f.from} onChange={set('from')} options={monthOptions} />
        <Select id="relTo" label="To Month-Year" value={f.to} onChange={set('to')} options={monthOptions} />
        <Select id="relDept" label="Department" value={f.dept} onChange={set('dept')} options={[['All', 'All Departments'], ...meta.departments.map(d => [d, d])]} />
        <Select id="relType" label="Employee Type" value={f.type} onChange={set('type')} options={['All', 'Trainee', 'Type-3', 'AE/TL'].map(t => [t, t])} />
        <Select id="basis" label="Relieving Basis" value={f.basis} onChange={changeBasis} options={[['actual', 'Actual Left Members'], ['scheduled', 'Scheduled Leaving Date']]} />
      </div>
      {chart && <div className="trend-bars" id="relievingChart">
        {rows.map(r => <div className="trend-group" key={r.month}>
          <div className="rel-pair">{SERIES.map(([k, label, color]) => <div key={k} className="trend-column" title={`${r.month} | ${label}: ${r[k]}`} style={{ background: color, height: r[k] / max * 170 + 2 }}><span className="chart-number">{number(r[k])}</span></div>)}</div>
          <small>{r.month}</small>
        </div>)}
      </div>}
      <div className="tile-legend">{SERIES.map(([k, label, color]) => <span key={k}><i style={{ background: color }} />{label}</span>)}</div>
      {!chart && <div className="tablewrap" id="relTable"><table>
        <thead><tr><th>Month</th><th>Relieving HC</th><th>Recruitment HC</th></tr></thead>
        <tbody id="relievingBody">{rows.map(r => <tr key={r.month}><td>{r.month}</td><td>{r.relieving}</td><td>{r.recruitment}</td></tr>)}</tbody>
      </table></div>}
    </section>
  );
}
