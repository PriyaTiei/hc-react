import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './services/api.js';
import MainLayout, { MENUS } from './layout/MainLayout.jsx';
import Login from './modules/auth/Login.jsx';
import Dashboard from './modules/dashboard/Dashboard.jsx';
import IdealPlan from './modules/ideal-plan/IdealPlan.jsx';
import MpBudget from './modules/mp-budget/MpBudget.jsx';
import RelieveRecruit from './modules/relieve-recruit/RelieveRecruit.jsx';
import Admin from './modules/admin/Admin.jsx';
const SCREENS = { dashboard: Dashboard, 'ideal-plan': IdealPlan, 'mp-budget': MpBudget, 'relieve-recruit': RelieveRecruit, admin: Admin };
export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [loggedOut, setLoggedOut] = useState(false);
  useEffect(() => {
    // Opening the link shows the login screen. Only a page refresh keeps you logged in.
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') { setUser(null); return; }
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);
  if (loggedOut) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#101c2d', color: 'white', fontFamily: 'Segoe UI, Arial', textAlign: 'center' }}>
      <div><h2>Logged out successfully</h2><p>Please close this browser tab.</p></div>
    </div>
  );
  if (user === undefined) return null;
  if (!user) return <Login onLogin={setUser} />;
  const allowed = MENUS.filter(m => user.menus.includes(m.id));
  const logout = () => {
    if (!window.confirm('Are you sure you want to logout?')) return;
    api('/auth/logout', {}).finally(() => setLoggedOut(true));
  };
  return (
    <MainLayout menus={allowed} onLogout={logout}>
      <Routes>
        {allowed.map(m => { const Screen = SCREENS[m.id]; return <Route key={m.id} path={'/' + m.id} element={<Screen user={user} />} />; })}
        <Route path="*" element={allowed[0] ? <Navigate to={'/' + allowed[0].id} replace /> : <p>No menu access. Ask your Admin.</p>} />
      </Routes>
    </MainLayout>
  );
}
