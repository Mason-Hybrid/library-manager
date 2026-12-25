// Gọi REST của máy chủ; lỗi nghiệp vụ trả về { code: "MSG xx", message }
const KEY = 'thuvien.token';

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

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const t = token.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, { code: 'MSG 08', message: 'Hệ thống đang bận hoặc gặp sự cố kết nối. Yêu cầu chưa được ghi nhận, vui lòng thử lại sau ít phút.' });
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    if (res.status === 401) token.set(null);
    throw new ApiError(res.status, data);
  }
  return data;
}
