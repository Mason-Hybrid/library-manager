import { demoApi, resetDemoState } from './demoFallback';

const KEY = 'thuvien.token';
const DEMO_ACTIVE_KEY = 'thuvien.demo.active';

let demoActive = (() => {
  try {
    return sessionStorage.getItem(DEMO_ACTIVE_KEY) === '1' || (localStorage.getItem(KEY) || '').startsWith('demo-');
  } catch {
    return false;
  }
})();

const listeners = new Set();

export const isDemoMode = () => demoActive;

export const subscribeDemoMode = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function markDemoActive() {
  const changed = !demoActive;
  demoActive = true;
  try { sessionStorage.setItem(DEMO_ACTIVE_KEY, '1'); } catch {}
  if (changed) listeners.forEach((fn) => fn(true));
}

export const token = {
  get: () => localStorage.getItem(KEY),
  set: (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY)),
};

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || 'Hệ thống đang bận hoặc gặp sự cố kết nối.');
    this.status = status;
    this.code = body?.code;
  }
}

async function callLocal(path, opts, t) {
  markDemoActive();
  try {
    return await demoApi(path, { ...opts, token: t });
  } catch (err) {
    if (err.status === 401) token.set(null);
    throw new ApiError(err.status || 400, { code: err.code, message: err.message });
  }
}

export function resetDemoData() {
  resetDemoState();
  markDemoActive();
}

export async function demoLoginDirect(username) {
  return callLocal('/api/auth/login', { method: 'POST', body: { username, password: 'matkhau123' } }, null);
}

export async function triggerDemoExpireHolds() {
  return callLocal('/api/demo/expire-holds', { method: 'POST' }, token.get());
}

export async function api(path, { method = 'GET', body } = {}) {
  const t = token.get();
  if (demoActive || (t && t.startsWith('demo-'))) {
    return callLocal(path, { method, body }, t);
  }
  const headers = { 'Content-Type': 'application/json' };
  if (t) headers.Authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    return callLocal(path, { method, body }, t);
  }
  const text = await res.text();
  let data = null;
  let isJson = true;
  if (text) {
    try { data = JSON.parse(text); } catch { isJson = false; }
  }
  if (!res.ok) {
    const proxyDown = res.status === 502 || res.status === 503 || res.status === 504 || (res.status === 500 && (!text.trim() || !isJson));
    if (proxyDown) {
      return callLocal(path, { method, body }, t);
    }
    if (res.status === 401) token.set(null);
    throw new ApiError(res.status, data);
  }
  return data;
}
