import { createContext, useContext, useEffect, useState } from 'react';
import { api, demoLoginDirect, isDemoMode, resetDemoData, subscribeDemoMode, token, triggerDemoExpireHolds } from '../api/client';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [demoMode, setDemoMode] = useState(() => isDemoMode());
  const [demoEpoch, setDemoEpoch] = useState(0);

  useEffect(() => subscribeDemoMode((active) => setDemoMode(active)), []);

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
  const quickSwitch = async (username) => {
    if (!username) {
      await logout();
      return null;
    }
    if (isDemoMode()) {
      const r = await demoLoginDirect(username);
      token.set(r.token);
      setUser(r.principal);
      return r.principal;
    }
    return login(username, 'matkhau123');
  };
  const resetDemo = async () => {
    const prevUsername = user?.username || null;
    resetDemoData();
    if (prevUsername) {
      const r = await demoLoginDirect(prevUsername);
      token.set(r.token);
      setUser(r.principal);
    } else {
      token.set(null);
      setUser(null);
    }
    setDemoEpoch((n) => n + 1);
  };
  const simulateExpireHolds = async () => {
    const res = await triggerDemoExpireHolds();
    setDemoEpoch((n) => n + 1);
    return res;
  };

  return (
    <Ctx.Provider value={{ user, ready, login, logout, demoMode, demoEpoch, quickSwitch, resetDemo, simulateExpireHolds }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
export const ROLE_LABEL = { READER: 'Độc giả', LIBRARIAN: 'Nhân viên', MANAGER: 'Quản lý', ADMIN: 'Quản trị' };
