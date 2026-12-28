import { useEffect, useState } from 'react';

export default function DeptChart({ result }) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [result]);
  const rows = result?.data.rows || [];
  const pages = Math.max(1, Math.ceil(rows.length / 7));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * 7, current * 7 + 7);
  const max = Math.max(1, ...visible.flatMap(r => [r.actual, r.plan ?? 0]));
  const tip = r => `${r.name}\nPlan: ${r.plan ?? 'Not available'}\nActual: ${r.actual}\nVariance: ${r.plan === null ? 'Not available' : r.actual - r.plan}` +
    (r.breakdown ? '\n\nEmployee Type Breakdown' + r.breakdown.map(b => `\n${b.type}: Plan ${b.plan ?? 'N/A'}, Actual ${b.actual}`).join('') : '');
  return (
    <section className="panel">
      <h3>Plan vs Actual{result ? ' · ' + result.filters.type : ' by Department'}</h3>
      <div className="chart-nav">
        <button type="button" aria-label="Previous departments" disabled={current === 0} onClick={() => setPage(current - 1)}>◀</button>
        <div className="chart-window"><div className="chart">
          {visible.map(r => {
            const leaving = Math.min(r.relieving, r.actual);
            return <div className="group" key={r.name}>
              <div className="bars">
                <div className="bar" title={tip(r)} style={{ height: (r.plan ?? 0) / max * 100 + '%' }}>{r.plan !== null && <span className="bar-value">{r.plan}</span>}</div>
                <div className="bar actual" title={tip(r)} style={{ height: r.actual / max * 100 + '%' }}>
                  {r.actual > 0 && <>
                    <div className="relieving-stack" title={'Relieving: ' + leaving} style={{ height: leaving / r.actual * 100 + '%' }} />
                    <div className="remaining-stack" title={'Actual remaining: ' + (r.actual - leaving)} />
                  </>}
                  <span className="bar-value">{r.actual}</span>
                </div>
              </div>
              <small>{r.name}</small>
            </div>;
          })}
        </div></div>
        <button type="button" aria-label="Next departments" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>▶</button>
      </div>
      <div className="legend"><span className="dot" /> Plan <span className="dot actual" /> Actual (remaining) <span className="dot relieving" /> Relieving (within Actual)</div>
    </section>
  );
}
