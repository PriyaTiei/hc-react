import { useState } from 'react';
import PlanTab from './PlanTab.jsx';
import VolumeTab from './VolumeTab.jsx';
import './IdealPlan.css';

export default function IdealPlan({ user }) {
  const [tab, setTab] = useState('plan');
  const [volumeOpened, setVolumeOpened] = useState(false);
  const admin = user.type === 'Admin';
  const tabButton = (id, label) => <button type="button" role="tab" aria-selected={tab === id} className={'plan-tab' + (tab === id ? ' active' : '')}
    onClick={() => { setTab(id); if (id === 'volume') setVolumeOpened(true); }}>{label}</button>;
  return (
    <div className="ip">
      <header className="page-header">
        <div><h1><span className="header-icon">▤</span>Plan Master</h1><p className="subtitle">Manage Ideal and Budgeted plans with effective dates</p></div>
        <div className="meta">User: <strong>{user.name}</strong></div>
        <div className="banner"><img src="/images/image_headcount-banner.png" alt="Headcount banner" /></div>
      </header>
      <div className="plan-tab-bar" role="tablist" aria-label="Plan and Volume">{tabButton('plan', 'Plan')}{tabButton('volume', 'Volume')}</div>
      <div hidden={tab !== 'plan'}><PlanTab admin={admin} /></div>
      <div hidden={tab !== 'volume'}>{volumeOpened && <VolumeTab admin={admin} />}</div>
    </div>
  );
}
