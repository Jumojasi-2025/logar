import { io, Socket } from 'socket.io-client';

export function createSocket(token: string) {
  return io((import.meta.env.VITE_API_URL ?? 'http://localhost:4000') as string, { auth: { token } });
}
