import { useEffect, useState } from 'react';
import { getMeta, getOverview } from './dashboardService.js';
import Overview from './Overview.jsx';
import Monthly from './Monthly.jsx';
import Reports from './Reports.jsx';
import './Dashboard.css';

export default function Dashboard({ user }) {
  const [tab, setTab] = useState('overview');
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ date: '', planType: 'Budgeted', dept: 'All', type: 'All', days: 15 });
  const [result, setResult] = useState(null); // { data, filters } that belong together
  const [error, setError] = useState('');

  useEffect(() => {
    getMeta().then(m => { setMeta(m); setFilters(f => ({ ...f, date: m.dates[0] || '' })); }).catch(e => setError(e.message));
  }, []);
  useEffect(() => {
    if (!filters.date) return;
    let current = true;
    getOverview(filters).then(data => { if (current) { setResult({ data, filters }); setError(''); } }).catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [filters]);

  const missing = result?.data.rows.filter(r => r.plan === null) || [];
  const badge = error ? '● Database error' : !meta ? '● Loading...' : !meta.dates.length ? '● No snapshots'
    : missing.length ? '● ' + missing.length + ' departments without Plan' : '● Database Connected';
  return (
    <div className="db">
      <header>
        <div><h1><span className="header-icon" aria-hidden="true">▥</span>Headcount Overview</h1><p>Plan vs Actual · Relieving · Bank M/P</p></div>
        <div className="header-meta"><span>{meta?.dates.length ? 'Latest Actual Snapshot: ' + meta.dates[0] : 'Last Updated: Not available'}</span><span className="user-label">User: <strong>{user.name}</strong></span></div>
        <div className="badge" title={error || (missing.length ? 'Missing Plan: ' + missing.slice(0, 8).map(r => r.name).join(', ') : '')}>{badge}</div>
        <div className="animated-banner"><img src="/images/image_headcount-banner.png" alt="Headcount Tracker Banner" /></div>
      </header>
      <div className="dashboard-scroll">
        <div className="dashboard-tabs" role="tablist" aria-label="Dashboard views">
          {[['overview', 'Overview'], ['monthly', 'Monthly Plan vs Actual'], ['reports', 'Employee Reports']].map(([id, label]) =>
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={'dash-tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
        </div>
        {meta && <>
          <div id="overviewTab" className="dash-view" hidden={tab !== 'overview'}><Overview meta={meta} filters={filters} setFilters={setFilters} result={result} /></div>
          <div id="monthlyTab" className="dash-view" hidden={tab !== 'monthly'}><Monthly meta={meta} /></div>
          <section className="panel dash-view" id="reports" hidden={tab !== 'reports'}><Reports meta={meta} dept={filters.dept} type={filters.type} active={tab === 'reports'} /></section>
        </>}
      </div>
    </div>
  );
}
