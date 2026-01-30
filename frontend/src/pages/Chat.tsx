import React, { useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { fetchRooms, fetchMessages, sendMessage } from '../shared/api';

export default function Chat({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const socket = useMemo(() => io((import.meta.env.VITE_API_URL ?? 'http://localhost:4000') as string, { auth: { token } }), [token]);

  useEffect(() => {
    socket.on('connect', () => console.log('connected'));
    socket.on('message:recv', (m: any) => setMessages((s) => [...s, m]));
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  useEffect(() => {
    fetchRooms(token).then(setRooms).catch(console.error);
  }, [token]);

  useEffect(() => {
    if (!active) return;
    fetchMessages(active, token).then((r) => setMessages(r)).catch(console.error);
    socket.emit('room:join', active);
    return () => {
      socket.emit('room:leave', active);
    };
  }, [active, socket, token]);

  async function onSend(e?: React.FormEvent) {
    e?.preventDefault();
    if (!active || !text) return;
    try {
      await sendMessage(active, text, token);
      setText('');
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="chat-root card">
      <aside className="sidebar">
        <h3>Rooms</h3>
        <ul>
          {rooms.map((r) => (
            <li key={r.id} className={r.id === active ? 'active' : ''} onClick={() => setActive(r.id)}>
              {r.name}
            </li>
          ))}
        </ul>
        <button onClick={onLogout} className="danger">
          Logout
        </button>
      </aside>
      <section className="pane">
        <div className="messages">
          {messages.map((m) => (
            <div key={m.id} className="message">
              <div className="meta">{m.authorId} • {new Date(m.createdAt).toLocaleTimeString()}</div>
              <div className="text">{m.text}</div>
            </div>
          ))}
        </div>
        <form className="composer" onSubmit={onSend}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something..." />
          <button type="submit">Send</button>
        </form>
      </section>
    </div>
  );
}
