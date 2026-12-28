import { formatDate, signed } from './format.js';

export default function Kpis({ result }) {
  const d = result?.data, f = result?.filters;
  const prefix = f && f.type !== 'All' ? f.type + ' ' : '';
  const pct = n => d.matched > 0 ? (100 * n / d.matched).toFixed(1) + '%' : 'N/A';
  const planned = d?.rows.filter(r => r.plan !== null) || [];
  const worst = planned.length ? planned.reduce((a, b) => Math.abs(b.actual - b.plan) > Math.abs(a.actual - a.plan) ? b : a) : null;
  const difference = d?.previousDate ? d.planActual - d.previousActual : 0;
  const card = (icon, label, value, details, tone = '') => (
    <div className="metric">
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-content"><span>{label}</span><strong className={tone}>{value}</strong></div>
      {details.map((x, i) => <div key={i} className={'kpi-detail' + (i ? ' kpi-secondary' : '')}>{x}</div>)}
    </div>
  );
  return (
    <div className="metrics">
      {card('📋', prefix + 'Plan HC', d?.totalPlan?.toLocaleString() ?? '—', [d ? <>Total Dept: {d.rows.length}<br />Plan available: {planned.length}</> : '—'])}
      {card('👥', prefix + 'Actual HC', d ? d.planActual.toLocaleString() : '—', d ? [
        'As on ' + formatDate(f.date) + (d.totalPlan > 0 ? ' · ' + (100 * d.planActual / d.totalPlan).toFixed(1) + '% of plan' : ' · Plan unavailable'),
        d.previousDate ? (difference > 0 ? '▲ +' : difference < 0 ? '▼ ' : '= ') + difference + ' vs ' + formatDate(d.previousDate) : 'No previous snapshot'] : ['—'])}
      {card('📊', 'Variance', d && d.variance !== null ? signed(d.variance) : '—', d ? [
        d.variance === null || !d.totalPlan ? 'Plan unavailable' : (Math.abs(d.variance) / d.totalPlan * 100).toFixed(1) + '% ' + (d.variance >= 0 ? 'above' : 'below') + ' plan',
        worst ? 'Largest gap: ' + worst.name + ' (' + signed(worst.actual - worst.plan) + ')' : 'Department gap unavailable'] : ['—'],
        !d || d.variance === null ? '' : d.variance >= 0 ? 'positive' : 'negative')}
      {card('🚶', 'Relieving HC', d ? d.relieving.toLocaleString() : '—', d ? [pct(d.relieving) + ' of selected Actual HC', 'Next ' + f.days + ' days'] : ['—'])}
      {card('🛡️', 'Bank M/P', d ? d.bank.toLocaleString() : '—', d ? [pct(d.bank) + ' of selected Actual HC', 'Reserve for absentees'] : ['—'])}
    </div>
  );
}
