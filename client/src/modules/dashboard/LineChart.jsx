import { monthName } from './format.js';

const COLORS = ['#4d9de0', '#49c4a5'];
export default function LineChart({ months, totals }) {
  if (!months.length || totals.length !== months.length) return <p>Choose a valid month range.</p>;
  const width = Math.max(660, months.length * 75);
  const max = Math.max(1, ...totals.flatMap(t => [t.plan ?? 0, t.actual ?? 0]));
  const x = i => 50 + (width - 95) * (i + 0.5) / months.length;
  const y = v => 225 - v / max * 175;
  return (<>
    <svg viewBox={`0 0 ${width} 280`} style={{ width, height: 280 }} role="img" aria-label="Monthly Plan and Actual headcount line chart">
      {['plan', 'actual'].map((key, j) => totals.map((t, i) => {
        const v = t[key], before = totals[i - 1]?.[key];
        if (v === null) return null;
        return <g key={key + i}>
          {before !== null && before !== undefined && <line x1={x(i - 1)} y1={y(before)} x2={x(i)} y2={y(v)} stroke={COLORS[j]} strokeWidth="3" />}
          <circle cx={x(i)} cy={y(v)} r="5" fill={COLORS[j]}><title>{months[i] + ' ' + key + ': ' + v}</title></circle>
          <text x={x(i)} y={y(v) + (j === 0 ? -13 : 20)} textAnchor="middle" fill={COLORS[j]} fontSize="12" fontWeight="bold">{v}</text>
        </g>;
      }))}
      {months.map((m, i) => <text key={m} x={x(i)} y="252" textAnchor="middle" fill="#d0e1f2" fontSize="12">{monthName(m)}</text>)}
    </svg>
    <p className="note"><span className="legend-dot" style={{ background: COLORS[0] }} /> Plan <span className="legend-dot" style={{ background: COLORS[1], marginLeft: 18 }} /> Actual</p>
  </>);
}
