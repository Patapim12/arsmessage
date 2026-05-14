import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, setUser, handleAccountRemoval } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!token) { setSocket(null); return; }
    const s = io(API_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    const removed = (payload = {}, fallbackKind = 'deleted') => handleAccountRemoval?.(payload, payload.kind || fallbackKind);
    s.on('connect', () => s.emit('auth:join'));
    s.on('user:updated', (nextUser) => setUser?.(nextUser));
    s.on('account:removed', (payload) => removed(payload, payload?.kind || 'deleted'));
    s.on('user:deleted', (payload) => removed(payload, 'deleted'));
    s.on('user:banned', (payload) => removed(payload, 'banned'));
    setSocket(s);
    return () => s.disconnect();
  }, [token, setUser, handleAccountRemoval]);

  const value = useMemo(() => ({ socket }), [socket]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
