import { useState } from 'react';
import DataManagement from './DataManagement.jsx';
import UsersList from './UsersList.jsx';
import ActualUpload from './ActualUpload.jsx';
import './Admin.css';

const TABS = [['users', 'Users List'], ['data', 'Data Management'], ['upload', 'Actual Upload']];

export default function Admin({ user }) {
  const [tab, setTab] = useState('users');
  return (
    <div className="adm">
      <header className="adm-head">
        <div><h1><span className="adm-icon">⚙</span>Admin</h1><p>Users, data management and actual upload</p></div>
        <div className="adm-meta">User: <strong>{user.name}</strong></div>
        <div className="adm-badge">● Database Connected</div>
        <div className="adm-banner"><img src="/images/image_headcount-banner.png" alt="Headcount banner" /></div>
      </header>
      <div className="admin-tabs" role="tablist">
        {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={'admin-tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'users' && <UsersList />}
      {tab === 'data' && <DataManagement />}
      {tab === 'upload' && <ActualUpload />}
    </div>
  );
}
