import { useState } from 'react';
import { signed } from './format.js';

export default function Donut({ rows }) {
  const [shown, setShown] = useState(null); // 'over' | 'under' | 'all'
  const eligible = rows.filter(r => r.plan !== null);
  const groups = { over: ['HC > Plan', eligible.filter(r => r.actual > r.plan)], under: ['HC ≤ Plan', eligible.filter(r => r.actual <= r.plan)], all: ['All Plan-available Departments', eligible] };
  const deg = eligible.length ? groups.over[1].length / eligible.length * 360 : 0;
  function move(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const angle = (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI + 360) % 360;
    setShown(angle < deg ? 'over' : 'under');
  }
  const key = (id, cls) => <span className={cls} onMouseEnter={() => setShown(id)} onMouseLeave={() => setShown(null)}>● {groups[id][0]}: <b>{groups[id][1].length}</b></span>;
  return (
    <section className="department-donut panel" aria-label="Plan-available department comparison">
      <h3>Departments vs Plan</h3>
      <div className="donut" role="img" aria-label="Department comparison donut" onMouseMove={move} onMouseLeave={() => setShown(null)}
        style={{ background: eligible.length ? `conic-gradient(#f2a45c 0deg ${deg}deg,#48c4a5 ${deg}deg 360deg)` : '#36516b' }}>
        <div className="donut-center"><strong>{eligible.length}</strong><small>Departments</small></div>
      </div>
      <div className="donut-legend">{key('over', 'over-key')}{key('under', 'under-key')}</div>
      {shown && <div className="donut-details">
        <strong>{groups[shown][0]} ({groups[shown][1].length})</strong>
        <table><tbody>
          <tr>{['Department', 'Plan', 'Actual', 'Variance'].map(h => <th key={h}>{h}</th>)}</tr>
          {groups[shown][1].map(r => <tr key={r.name}><td>{r.name}</td><td>{r.plan}</td><td>{r.actual}</td><td>{signed(r.actual - r.plan)}</td></tr>)}
        </tbody></table>
      </div>}
    </section>
  );
}
