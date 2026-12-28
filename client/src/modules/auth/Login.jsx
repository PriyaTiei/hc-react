import { useState } from 'react';
import { api } from '../../services/api.js';
import './Login.css';
export default function Login({ onLogin }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    try { onLogin(await api('/auth/login', { userId: userId.trim(), password })); }
    catch (err) { setMessage(err instanceof TypeError || err instanceof SyntaxError ? 'Login could not be completed. Check that the server is running.' : err.message); setBusy(false); }
  }
  if (closed) return <div className="login-page"><div><h2>Application closed successfully</h2><p>Please close this browser tab.</p></div></div>;
  return (
    <div className="login-page">
      <main className="login-card">
        <img className="brand-logo" src="/images/logo.png" alt="TIE India logo" />
        <h1><span className="title-icon" aria-hidden="true">▥</span>HC Tracker</h1>
        <p className="subtitle">Headcount Management System</p>
        <form onSubmit={submit}>
          <label className="input-wrap"><span className="field-icon" aria-hidden="true">♙</span>
            <input id="userId" placeholder="User ID" aria-label="User ID" autoComplete="username" required maxLength={100} value={userId} onChange={e => setUserId(e.target.value)} /></label>
          <label className="input-wrap"><span className="field-icon" aria-hidden="true">♙</span>
            <input id="password" type={show ? 'text' : 'password'} placeholder="Password" aria-label="Password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="eye" id="togglePassword" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>◉</button></label>
          <div className="login-actions">
            <button className="login-button" id="loginButton" type="submit" disabled={busy}>Login</button>
            <button className="login-button cancel-button" id="cancelButton" type="button" onClick={() => window.confirm('Are you sure you want to exit HC Tracker?') && setClosed(true)}>Cancel</button>
          </div>
          <p className="feedback" id="feedback" role="status" aria-live="polite">{message}</p>
        </form>
        <img className="illustration" src="/images/image_left pane.gif" alt="Headcount Tracker illustration" />
        <div className="footer">HC Tracker</div>
      </main>
    </div>
  );
}
