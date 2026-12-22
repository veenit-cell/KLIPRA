export interface UserProfile {
  id: string;
  email: string;
  name: string;
  plan: string;
  credits: number;
}

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});
  if (method !== 'GET' && method !== 'HEAD') {
    if (inMemoryCsrfToken) {
      headers.set('X-CSRF-Token', inMemoryCsrfToken);
    }
    if (!headers.has('Content-Type') && !(init.body instanceof ArrayBuffer) && !ArrayBuffer.isView(init.body)) {
      headers.set('Content-Type', 'application/json');
    }
  }

  const resp = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers,
  });

  const isJson = resp.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await resp.json() : null;
  if (!resp.ok) {
    throw new Error(data?.error || `Request failed (${resp.status})`);
  }
  return data as T;
}

export const api = {
  async getMe(): Promise<{ user: UserProfile | null; csrfToken: string | null }> {
    const res = await apiFetch<{ user: UserProfile | null; csrfToken: string | null }>('/api/auth/me');
    setCsrfToken(res.csrfToken);
    return res;
  },

  async register(name: string, email: string, password: string): Promise<UserProfile> {
    const res = await apiFetch<{ user: UserProfile; csrfToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setCsrfToken(res.csrfToken);
    return res.user;
  },

  async login(email: string, password: string): Promise<UserProfile> {
    const res = await apiFetch<{ user: UserProfile; csrfToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setCsrfToken(res.csrfToken);
    return res.user;
  },

  async logout(): Promise<void> {
    await apiFetch('/api/auth/logout', { method: 'POST', body: '{}' });
    setCsrfToken(null);
  },

  getCopilotMessages: () =>
    apiFetch<{ messages: { id: string; role: string; content: string; meta_json: string | null; created_at: string }[] }>('/api/copilot/messages'),

  sendCopilotMessage: (content: string) =>
    apiFetch<{
      userMessage: { id: string; role: string; content: string; created_at: string };
      assistantMessage: { id: string; role: string; content: string; meta_json: string | null; created_at: string };
      credits: number;
    }>('/api/copilot/messages', { method: 'POST', body: JSON.stringify({ content }) }),

  getLibrary: (q = '', niche = 'All') =>
    apiFetch<{ templates: any[] }>(`/api/library?q=${encodeURIComponent(q)}&niche=${encodeURIComponent(niche)}`),

  saveTemplate: (payload: any) =>
    apiFetch('/api/library', { method: 'POST', body: JSON.stringify(payload) }),

  getScripts: () => apiFetch<{ scripts: any[] }>('/api/scripts'),

  generateScript: (payload: { topic: string; niche: string; format?: string }) =>
    apiFetch<{ script: any; engine: string; credits: number }>('/api/scripts/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createScript: (payload: any) =>
    apiFetch<{ script: any }>('/api/scripts', { method: 'POST', body: JSON.stringify(payload) }),

  updateScript: (id: string, payload: any) =>
    apiFetch<{ script: any }>(`/api/scripts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteScript: (id: string) =>
    apiFetch(`/api/scripts/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' }),

  getCompetitors: () => apiFetch<{ competitors: any[] }>('/api/competitors'),

  addCompetitor: (payload: any) =>
    apiFetch<{ competitor: any }>('/api/competitors', { method: 'POST', body: JSON.stringify(payload) }),

  deleteCompetitor: (id: string) =>
    apiFetch(`/api/competitors/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' }),

  getCreators: () => apiFetch<{ creators: any[]; posts: any[] }>('/api/creators'),

  createCreator: (payload: any) =>
    apiFetch<{ creator: any }>('/api/creators', { method: 'POST', body: JSON.stringify(payload) }),

  createPost: (payload: any) =>
    apiFetch<{ post: any }>('/api/posts', { method: 'POST', body: JSON.stringify(payload) }),

  updatePostStatus: (id: string, status: string) =>
    apiFetch<{ post: any }>(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deletePost: (id: string) =>
    apiFetch(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' }),

  getMedia: () => apiFetch<{ assets: any[] }>('/api/media'),

  async uploadMedia(blob: Blob, filename: string, scriptId?: string): Promise<any> {
    const buf = await blob.arrayBuffer();
    const mime = blob.type.includes('mp4') ? 'video/mp4' : 'video/webm';
    return apiFetch('/api/media/upload', {
      method: 'POST',
      headers: {
        'Content-Type': mime,
        'X-File-Name': filename,
        ...(scriptId ? { 'X-Script-Id': scriptId } : {}),
      },
      body: buf,
    });
  },

  renderMedia: (id: string, payload: { verticalCrop: boolean; trimStartSec: number; maxDurationSec: number; captionText: string }) =>
    apiFetch<{ asset: any }>(`/api/media/${encodeURIComponent(id)}/render`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteMedia: (id: string) =>
    apiFetch(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' }),

  getVault: () => apiFetch<{ keys: { provider: string; key_hint: string; updated_at: string }[] }>('/api/vault'),

  saveVaultKey: (provider: 'openai' | 'gemini', apiKey: string) =>
    apiFetch<{ provider: string; key_hint: string; updated_at: string }>('/api/vault', {
      method: 'POST',
      body: JSON.stringify({ provider, apiKey }),
    }),

  deleteVaultKey: (provider: string) =>
    apiFetch(`/api/vault/${encodeURIComponent(provider)}`, { method: 'DELETE', body: '{}' }),

  getSecurityOverview: () =>
    apiFetch<{ sessions: any[]; auditLogs: any[] }>('/api/security/overview'),

  revokeOtherSessions: () =>
    apiFetch('/api/security/revoke-others', { method: 'POST', body: '{}' }),
};
