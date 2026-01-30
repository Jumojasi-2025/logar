import React, { useState } from 'react';
import Login from './pages/Login';
import Chat from './pages/Chat';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  return (
    <div className="app-root">
      {!token ? <Login onLogin={(t) => setToken(t)} /> : <Chat token={token} onLogout={() => setToken(null)} />}
    </div>
  );
}
