import { useCallback, useEffect, useState } from 'react';
import { get } from './mpBudgetService.js';
import PlanTab from './PlanTab.jsx';
import MappingMaster from './MappingMaster.jsx';
import DeptMaster from './DeptMaster.jsx';
import VolInfo from './VolInfo.jsx';
import './MpBudget.css';

const TABS = [['budget', 'Budget Plan'], ['recruitment', 'Recruitment Plan'], ['master', 'Emp. Type Master'], ['department', 'Department Master'], ['volumeInfo', 'Vol. Info']];

export default function MpBudget({ user }) {
  const [tab, setTab] = useState('budget');
  const [data, setData] = useState(null); // departments + mappings
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null);
  const admin = user.type === 'Admin';
  const dialog = useCallback((title, text) => setMessage({ title, text }), []);
  const reload = useCallback(async () => {
    try { setData(await get('/load')); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const planTab = tab === 'budget' || tab === 'recruitment';
  return (
    <div className="mpb">
      <header>
        <div><h1><span className="header-icon">▦</span>MP Budget</h1><p className="subtitle">Budget Plan · Recruitment Plan · Emp. Type Master</p></div>
        <div className="meta">Status: <span>{error ? 'Database connection failed' : data ? 'Database connected' : 'Not connected'}</span><br />User: <strong>{user.name}</strong></div>
        <div className="banner"><img src="/images/image_headcount-banner.png" alt="Headcount banner" /></div>
      </header>
      <div className="scroll">
        <div className="tabs" role="tablist" aria-label="MP Budget sections">
          {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
          <button type="button" className="tab more" onClick={() => dialog('Future tabs', 'No more tabs yet.')}>More ▾</button>
        </div>
        {error && <div className="notice">Database connection failed: {error}</div>}
        {data && <>
          <section className="view" hidden={!planTab}><PlanTab section={tab === 'recruitment' ? 'recruitment' : 'budget'} active={planTab} departments={data.departments} admin={admin} dialog={dialog} /></section>
          {tab === 'master' && <section className="view" id="master"><MappingMaster rows={data.mappings} reload={reload} admin={admin} dialog={dialog} /></section>}
          {tab === 'department' && <section className="view" id="department"><DeptMaster rows={data.departments} reload={reload} admin={admin} dialog={dialog} /></section>}
          {tab === 'volumeInfo' && <section className="view" id="volumeInfo"><VolInfo /></section>}
        </>}
      </div>
      {message && <div className="modal"><div className="modal-box">
        <h2>{message.title}</h2><p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
        <button type="button" className="btn primary" autoFocus onClick={() => setMessage(null)}>Close</button>
      </div></div>}
    </div>
  );
}
