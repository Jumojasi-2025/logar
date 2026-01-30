const API = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000') as string;

async function request(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error || res.statusText);
  }
  return res.json();
}

export async function login(email: string, password: string) {
  return request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export async function fetchRooms(token: string) {
  return request('/api/rooms', { headers: { Authorization: `Bearer ${token}` } });
}

export async function fetchMessages(roomId: string, token: string) {
  return request(`/api/rooms/${roomId}/messages`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function sendMessage(roomId: string, text: string, token: string) {
  return request('/api/messages', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ roomId, text }) });
}
