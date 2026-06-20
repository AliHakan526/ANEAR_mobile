import * as SecureStore from 'expo-secure-store';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:3000/api/v1';

async function getToken() {
  return await SecureStore.getItemAsync('ANEAR_TOKEN');
}

async function getRefresh() {
  return await SecureStore.getItemAsync('ANEAR_REFRESH');
}

async function setToken(token) {
  if (token) await SecureStore.setItemAsync('ANEAR_TOKEN', token);
}

async function setRefresh(r) {
  if (r) await SecureStore.setItemAsync('ANEAR_REFRESH', r);
}

async function refreshToken() {
  const refresh = await getRefresh();
  if (!refresh) return null;
  const resp = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: refresh })
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (data.token) await setToken(data.token);
  return data.token || null;
}

async function fetchWithAuth(path, opts = {}) {
  let token = await getToken();
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let resp = await fetch(`${API_BASE}${path}`, Object.assign({}, opts, { headers }));

  if (resp.status === 401) {
    // try refresh once
    const newToken = await refreshToken();
    if (!newToken) return resp;
    headers['Authorization'] = `Bearer ${newToken}`;
    resp = await fetch(`${API_BASE}${path}`, Object.assign({}, opts, { headers }));
  }
  return resp;
}

export { fetchWithAuth, getToken, setToken, getRefresh, setRefresh };
