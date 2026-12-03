const TOKEN_KEY = 'cmm_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

async function request(path, options = {}) {
  const token = getToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `请求失败 (${response.status})`);
  return data;
}

export const api = {
  meta: () => request('/api/meta'),
  stories: (params = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'all'));
    return request(`/api/stories?${query.toString()}`);
  },
  login: (nickname) =>
    request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname }),
    }),
  me: () => request('/api/auth/me'),
  create: (formData) => request('/api/stories', { method: 'POST', body: formData }),
  remove: (id) => request(`/api/stories/${id}`, { method: 'DELETE' }),
};
