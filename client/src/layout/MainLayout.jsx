import { NavLink } from 'react-router-dom';
import './MainLayout.css';
export const MENUS = [
  { id: 'dashboard', label: '◫ Dashboard' }, { id: 'ideal-plan', label: '▤ Ideal Plan' },
  { id: 'mp-budget', label: '▦ MP Budget' }, { id: 'relieve-recruit', label: '⇄ Relieve vs Recruit' },
  { id: 'admin', label: '⚙ Admin' },
];
export default function MainLayout({ menus, onLogout, children }) {
  return (
    <div className="app-shell">
      <aside>
        <h2><img src="/images/logo.png" alt="Company Logo" className="sidebar-logo" />HC Tracker</h2>
        <nav aria-label="Main navigation">
          {menus.map(m => <NavLink key={m.id} to={'/' + m.id}>{m.label}</NavLink>)}
          <a href="#" onClick={e => { e.preventDefault(); onLogout(); }}>⏻ Logout</a>
        </nav>
        <div className="sidebar-gif"><img src="/images/image_left pane.gif" alt="Headcount Animation" /></div>
      </aside>
      <main>{children}</main>
    </div>
  );
}
