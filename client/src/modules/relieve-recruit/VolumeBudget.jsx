import { useState } from 'react';
import { getVolumeBudget } from './relieveRecruitService.js';
import { Select, Actions, useData, number, exportExcel } from './common.jsx';

const GROUPS = { below: ['Trainees', 'AE / DS', 'OP', 'TL'], above: ['GL', 'AM / DM', 'Mgr / Sr. Mgr', 'Expat + MD', 'DGM ~ GM', 'AVP ~ DMD'] };
const COLORS = ['#40bba2', '#e9b35e', '#ae93f0', '#e17f9c', '#5da9df', '#d1c368', '#8bc4ad', '#c98ab9'];
const PRIORITY = ['TNGA + ENGINE', 'GD + ENGINE', 'TNGA + PARTS'];
const rank = k => PRIORITY.indexOf(k) < 0 ? 999 : PRIORITY.indexOf(k);
const change = (a, b) => a && b && b > 0 ? (a / b - 1) * 100 : null;

function Insight({ label, value, delta }) {
  return <article><span>{label}</span><strong>{!!delta && <span className={'trend-icon ' + (delta > 0 ? 'trend-up' : 'trend-down')}>{delta > 0 ? '▲' : '▼'}</span>}{value}</strong></article>;
}
export default function VolumeBudget({ meta, onError }) {
  const [f, setF] = useState({ from: meta.vbFrom, to: meta.vbTo, division: 'All', plan: 'HC', group: 'below', type: 'All', dept: 'All' });
  const [chart, setChart] = useState(true);
  const items = useData(getVolumeBudget, f, onError);
  const set = key => v => setF(x => ({ ...x, [key]: v, ...(key === 'group' && !GROUPS[v].includes(x.type) ? { type: 'All' } : {}) }));

  const both = items.filter(x => x.volume !== null && x.budget !== null && x.budget > 0);
  const volumes = items.filter(x => x.volume !== null), budgets = items.filter(x => x.budget !== null);
  const vd = change(volumes.at(-1)?.volume, volumes.at(-2)?.volume), bd = change(budgets.at(-1)?.budget, budgets.at(-2)?.budget);
  const last = both.at(-1), before = both.at(-2);
  const ratio = last ? last.volume / last.budget : null;
  const rd = last && before ? change(ratio, before.volume / before.budget) : null;
  const percent = d => d === null ? 'N/A' : Math.abs(d).toFixed(1) + '%';
  const keys = [...new Set(items.flatMap(x => x.stack.map(s => s[0])))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const color = k => COLORS[keys.indexOf(k) % COLORS.length];
  const maxV = Math.max(1, ...items.map(x => x.volume || 0)), maxB = Math.max(1, ...items.map(x => x.budget || 0));
  const months = meta.volMonths.map(m => [m, m]);
  const download = () => exportExcel(items.map(x => ({ Month: x.month, Volume: x.volume ?? '', Division: f.division, UOM: 'NOS-equivalent', 'Budget Plan': f.plan, Budget: x.budget ?? '', 'Volume per Budget': x.volume !== null && x.budget > 0 ? x.volume / x.budget : '' })), 'Vol_x_Budget.xlsx');

  return (
    <section className="panel" id="volBudgetPanel">
      <div className="section-head"><h3>Vol x Budget</h3><Actions chart={chart} setChart={setChart} onExport={download} /></div>
      <div className="report-controls vb-filters">
        <Select id="vbFrom" label="From Month" value={f.from} onChange={set('from')} options={months} />
        <Select id="vbTo" label="To Month" value={f.to} onChange={set('to')} options={months} />
        <Select id="vbDivision" label="Division" value={f.division} onChange={set('division')} options={[['All', 'All Divisions'], ...meta.divisions.map(d => [d, d])]} />
        <Select id="vbPlan" label="Budget Plan Type" value={f.plan} onChange={set('plan')} options={['HC', 'HW', 'OT'].map(k => [k, k + ' Plan'])} />
        <Select id="vbGroup" label="Employee Group" value={f.group} onChange={set('group')} options={[['below', 'Up to TL'], ['above', 'Above TL']]} />
        <Select id="vbType" label="Employee Type" value={f.type} onChange={set('type')} options={[['All', 'All within group'], ...GROUPS[f.group].map(t => [t, t])]} />
        <Select id="vbDept" label="Budget Department" value={f.dept} onChange={set('dept')} options={[['All', 'All Departments'], ...meta.budgetCodes.map(c => [c, c])]} />
      </div>
      <p className="hint">1 SET = 1 NOS. Hover for details.</p>
      <div className="vb-insights" id="vbInsights">
        <Insight label="Volume Trend" value={percent(vd)} delta={vd} />
        <Insight label="Budget Trend" value={percent(bd)} delta={bd} />
        <Insight label="Volume / Budget" delta={rd} value={ratio === null ? 'N/A' : number(ratio) + ' NOS-equivalent/' + f.plan + (rd === null ? '' : ' (' + percent(rd) + ')')} />
      </div>
      {chart && <div className="vb-chart" id="vbChart" role="img" aria-label="Monthly volume and budget comparison">
        {items.map(x => <div className="vb-month" key={x.month}>
          <div className="vb-pair">
            <div className="vb-stack" style={{ height: x.volume === null ? 0 : x.volume / maxV * 190 }}>
              {keys.map(k => {
                const found = x.stack.find(s => s[0] === k);
                if (!found) return null;
                const tip = `${x.month} | ${k} | ${number(found[1])} NOS-equivalent\n` + x.details.filter(d => d.division + ' + ' + d.type === k).map(d => `Division: ${d.division} | UOM: ${d.uom} | Volume: ${number(d.qty)} | Update: ${d.updateMonth}`).join('\n');
                return <div key={k} className="vb-segment" title={tip} style={{ background: color(k), height: (x.volume ? found[1] / x.volume * 100 : 0) + '%' }} />;
              })}
              {x.volume !== null && <span className="chart-number">{number(x.volume)}</span>}
            </div>
            <div className="vb-budget" style={{ height: x.budget === null ? 0 : x.budget / maxB * 190 }}
              title={`${x.month} | ${f.plan} Budget: ${x.budget === null ? 'Missing' : number(x.budget)}\n` + x.byType.map(([t, q]) => t + ': ' + number(q)).join('\n')}>
              {x.budget !== null && <span className="chart-number">{number(x.budget)}</span>}
            </div>
          </div>
          <small>{x.month}</small>
        </div>)}
      </div>}
      <div className="tile-legend" id="vbLegend">
        {keys.map(k => <span key={k}><i style={{ background: color(k) }} />{k}</span>)}
        <span><i style={{ background: '#4d9de0' }} />{f.plan} Budget</span>
      </div>
      {!chart && <div className="tablewrap" id="vbTable"><table>
        <thead><tr><th>Month</th><th>Volume</th><th>Budget</th><th>Volume / Budget</th></tr></thead>
        <tbody id="vbBody">{items.map(x => <tr key={x.month}><td>{x.month}</td><td>{x.volume === null ? 'Missing' : number(x.volume)}</td><td>{x.budget === null ? 'Missing' : number(x.budget)}</td><td>{x.volume !== null && x.budget > 0 ? number(x.volume / x.budget) : 'N/A'}</td></tr>)}</tbody>
      </table></div>}
      {both.length === 0 && <p className="hint">No month has both Volume and Budget.</p>}
    </section>
  );
}
