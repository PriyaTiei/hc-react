import { useEffect, useState } from 'react';
import { getMeta } from './relieveRecruitService.js';
import Relieving from './Relieving.jsx';
import VolumeBudget from './VolumeBudget.jsx';
import './RelieveRecruit.css';

export default function RelieveRecruit({ user }) {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { getMeta().then(setMeta).catch(e => setError(e.message)); }, []);
  return (
    <div className="rr">
      <header className="page-header">
        <div><h1><span className="header-icon">⇄</span>Relieve vs Recruit</h1><p>Headcount Tracker</p></div>
        <div className="meta">User: <strong>{user.name}</strong></div>
        <span className="badge">{error ? 'Database error: ' + error : meta ? '● Database Connected' : 'Loading...'}</span>
        <div className="banner"><img src="/images/image_headcount-banner.png" alt="Headcount banner" /></div>
      </header>
      <div className="page-scroll">
        {meta && <><Relieving meta={meta} onError={setError} /><VolumeBudget meta={meta} onError={setError} /></>}
      </div>
    </div>
  );
}
