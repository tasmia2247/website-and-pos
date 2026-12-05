import { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../state/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('admin@fashion.local');
  const [password, setPassword] = useState('admin123');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const data = await api.login(email, password);
      login(data.user, data.accessToken);
      nav('/', { replace: true });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-visual">
        <div>
          <div style={{ fontSize: 13, letterSpacing: '0.24em', color: '#d4a373', marginBottom: 32 }}>
            ARANYA · ADMIN
          </div>
          <h1>
            Run your store<br />
            with <em>clarity</em>.
          </h1>
          <p>
            Catalogue, orders, inventory and payments —
            every piece of your business in one calm interface.
          </p>
        </div>
        <div className="footer">
          © {new Date().getFullYear()} · Internal use only
        </div>
      </div>
      <div className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to continue to the admin.</p>

          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {err && <div className="text-err" style={{ fontSize: 13, marginBottom: 12 }}>{err}</div>}
          <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="note">
            <strong>Dev login:</strong><br />
            admin@fashion.local / admin123
          </div>
        </form>
      </div>
    </div>
  );
}
