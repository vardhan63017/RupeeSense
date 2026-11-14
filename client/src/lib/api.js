const TOKEN_KEY = 'rupeesense_token';

// Base URL of the backend. In dev: same-origin (Vite proxies /api → :5000).
// In production: set VITE_API_URL (e.g. https://rupeesense-api.up.railway.app).
export const apiBase = import.meta.env.VITE_API_URL || '';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable (private mode) — session lasts for the tab only
  }
}

export class ApiRequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(method, path, body) {
  const token = getToken();
  const res = await fetch(`${apiBase}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = { success: false, error: { code: 'NETWORK', message: `Unexpected response (${res.status})` } };
  }
  if (!res.ok || json?.success === false) {
    throw new ApiRequestError(
      res.status,
      json?.error?.code || 'ERROR',
      json?.error?.message || `Request failed with status ${res.status}`,
    );
  }
  return json.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
