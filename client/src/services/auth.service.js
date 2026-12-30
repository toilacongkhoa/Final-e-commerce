import { api, csrfHeaders, setAccessToken } from '../lib/api';

export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  setAccessToken(data.accessToken);
  return data.user;
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload);
  setAccessToken(data.accessToken);
  return data.user;
}

export async function logout() {
  try {
    await api.post('/auth/logout', null, { headers: csrfHeaders() });
  } finally {
    setAccessToken(null);
  }
}
