import { createContext, useContext, useEffect, useState } from 'react';
import { api, token } from '../api/client';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!token.get()) { setReady(true); return; }
    api('/api/auth/me').then(setUser).catch(() => token.set(null)).finally(() => setReady(true));
  }, []);

  const login = async (username, password) => {
    const r = await api('/api/auth/login', { method: 'POST', body: { username, password } });
    token.set(r.token);
    setUser(r.principal);
    return r.principal;
  };
  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    token.set(null);
    setUser(null);
  };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
export const ROLE_LABEL = { READER: 'Độc giả', LIBRARIAN: 'Nhân viên', MANAGER: 'Quản lý', ADMIN: 'Quản trị' };
