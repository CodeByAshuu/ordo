import { io } from 'socket.io-client';
import { TOKEN_STORAGE_KEY } from './api';

function getSocketUrl() {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  return apiBase.replace(/\/api\/?$/, '');
}

export function createSocketConnection() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  return io(getSocketUrl(), {
    auth: { token },
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
}
