import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth.js';
import { getToken, setToken } from '../api/client.js';

const AuthContext = createContext(null);
const ACCOUNT_NOTICE_KEY = 'ars_account_removed_notice';
const ACCOUNT_REMOVAL_CODES = new Set(['ACCOUNT_DELETED', 'ACCOUNT_BANNED']);

function syncLanguage(user) {
  if (user?.language) {
    localStorage.setItem('ars_language', user.language);
    window.dispatchEvent(new Event('ars:language'));
  }
}

function loadAccountRemovalNotice() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_NOTICE_KEY) || 'null');
  } catch {
    return null;
  }
}

function normalizeAccountNotice(details = {}, fallbackKind = 'deleted') {
  const kind = details.kind === 'banned' || fallbackKind === 'banned' ? 'banned' : 'deleted';
  const message = details.message || (kind === 'banned'
    ? 'Ваш аккаунт заблокирован. Можно подать апелляцию.'
    : 'Ваш аккаунт удалён. Можно подать апелляцию.');
  return {
    kind,
    message,
    reason: details.reason || '',
    appealAllowed: details.appealAllowed !== false,
    user: details.user || null,
    createdAt: new Date().toISOString()
  };
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [accountRemovalNotice, setAccountRemovalNotice] = useState(() => loadAccountRemovalNotice());
  const [loading, setLoading] = useState(Boolean(token));

  const clearAccountRemovalNotice = useCallback(() => {
    localStorage.removeItem(ACCOUNT_NOTICE_KEY);
    setAccountRemovalNotice(null);
  }, []);

  const handleAccountRemoval = useCallback((details = {}, fallbackKind = 'deleted') => {
    const notice = normalizeAccountNotice(details, fallbackKind);
    localStorage.setItem(ACCOUNT_NOTICE_KEY, JSON.stringify(notice));
    setAccountRemovalNotice(notice);
    setToken(null);
    setTokenState(null);
    setUser(null);
    window.dispatchEvent(new CustomEvent('ars:accountRemoved', { detail: notice }));
    if (window.location.pathname !== '/account-removed') window.location.assign('/account-removed');
    return notice;
  }, []);

  useEffect(() => {
    let alive = true;
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then((data) => {
        if (alive) {
          setUser(data.user);
          syncLanguage(data.user);
        }
      })
      .catch((err) => {
        if (ACCOUNT_REMOVAL_CODES.has(err.code)) {
          handleAccountRemoval(err.details || {}, err.code === 'ACCOUNT_BANNED' ? 'banned' : 'deleted');
          return;
        }
        setToken(null);
        setTokenState(null);
        setUser(null);
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [token, handleAccountRemoval]);

  const login = useCallback(async (identifier, password) => {
    try {
      const data = await authApi.login({ identifier, password });
      setToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
      clearAccountRemovalNotice();
      syncLanguage(data.user);
      return data;
    } catch (err) {
      if (ACCOUNT_REMOVAL_CODES.has(err.code)) {
        handleAccountRemoval(err.details || {}, err.code === 'ACCOUNT_BANNED' ? 'banned' : 'deleted');
      }
      throw err;
    }
  }, [clearAccountRemovalNotice, handleAccountRemoval]);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    clearAccountRemovalNotice();
    syncLanguage(data.user);
    return data;
  }, [clearAccountRemovalNotice]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch {}
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    token,
    user,
    setUser,
    loading,
    login,
    register,
    logout,
    authenticated: Boolean(token && user),
    accountRemovalNotice,
    clearAccountRemovalNotice,
    handleAccountRemoval
  }), [token, user, loading, login, register, logout, accountRemovalNotice, clearAccountRemovalNotice, handleAccountRemoval]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
