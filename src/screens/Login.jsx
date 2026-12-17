import React, { useState } from 'react';
import { login } from '../lib/auth.js';
import { CLOUD } from '../lib/config.js';

export default function Login({ onLogin }) {
  const [u, setU] = useState('andrea');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { onLogin(await login(u, p)); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <form className="card login-card" onSubmit={submit}>
        <img src="./icon.svg" alt="" width="64" height="64" />
        <h1>Oposiciones</h1>
        <p className="muted">Entra para seguir donde lo dejaste.</p>
        <label>Usuario<input value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoComplete="username" /></label>
        <label>Contraseña<input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
        {err && <div className="error">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        {!CLOUD && <p className="muted small">Modo local: el progreso se guarda solo en este dispositivo. La primera contraseña que escribas quedará como la de ese usuario.</p>}
      </form>
    </div>
  );
}
