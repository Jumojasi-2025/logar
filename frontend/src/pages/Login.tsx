import React, { useState } from 'react';
import { login } from '../shared/api';

export default function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const res = await login(email, password);
      onLogin(res.accessToken);
    } catch (e: any) {
      setErr(e?.message || 'Login failed');
    }
  }

  return (
    <main className="card">
      <h1>Logar — Chat</h1>
      <form onSubmit={submit}>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        <div className="actions">
          <button type="submit">Sign in</button>
        </div>
        {err && <p className="error">{err}</p>}
      </form>
      <p className="muted">Tip: use the register endpoint to create an account.</p>
    </main>
  );
}
