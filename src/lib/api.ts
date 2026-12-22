export interface UserProfile {
  id: string;
  email: string;
  name: string;
  plan: string;
  credits: number;
}

let inMemoryCsrfToken: string | null = null;
let backendMode: 'unknown' | 'server' | 'edge' = 'unknown';

export function getBackendMode(): 'unknown' | 'server' | 'edge' {
  return backendMode;
}

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function detectBackend(): Promise<'server' | 'edge'> {
  if (backendMode !== 'unknown') return backendMode;
  try {
    const res = await fetch('/api/health', { credentials: 'same-origin' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const j = await res.json();
      if (j?.ok) {
        backendMode = 'server';
        return 'server';
      }
    }
  } catch {
    // static edge fallback
  }
  backendMode = 'edge';
  return 'edge';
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

// ===== Edge Static Mode (for Vercel deployment without local SQLite server) =====
const EDGE_KEY = 'klipra_edge_workspace_v1';

interface EdgeState {
  user: (UserProfile & { pwHash: string; salt: string }) | null;
  loggedIn: boolean;
  conversations: { id: string; title: string; created_at: string; updated_at: string }[];
  messages: any[];
  templates: any[];
  scripts: any[];
  competitors: any[];
  creators: any[];
  posts: any[];
  strategy: {
    workspace_name: string;
    product_name: string;
    product_desc: string;
    target_audience: string;
    niche: string;
    cadence: string;
  };
  trialReels: any[];
  vaultKeys: { provider: string; key_hint: string; updated_at: string }[];
  auditLogs: any[];
}

const DEFAULT_TEMPLATES = [
  { id: 'tpl-1', title: 'Molten Reveal Macro Pull', niche: 'Food & Cafe', format: 'Sensory Loop', views: '67.6M', retention_pct: 76, duration_sec: 22, hook_text: '“Wait until you hear the crunch at second 0:03…”', body_outline: '0:00 Macro spoon pull with silence break\n0:04 Overhead ingredient pour\n0:14 Close-up texture bite\n0:19 Location / drop reminder', cta_text: 'Link in bio before Friday batch sells out.' },
  { id: 'tpl-2', title: '$7/Day Cafe Ratio Breakdown', niche: 'Food & Cafe', format: 'Cost Breakdown', views: '41.3M', retention_pct: 73, duration_sec: 19, hook_text: '“You’re burning $7 every morning when this takes 12 seconds.”', body_outline: '0:00 Pour iced milk over espresso swirl\n0:05 Show exact 2:1 ratio on screen\n0:12 Cost comparison pill ($0.68 vs $7.20)\n0:16 Pour finish + taste', cta_text: 'Grab our starter roast bag in bio.' },
  { id: 'tpl-3', title: '2-Step Barrier Routine Myth', niche: 'Skincare', format: 'Myth Buster', views: '18.4M', retention_pct: 71, duration_sec: 26, hook_text: '“Dermatologists quietly stopped recommending 6-step routines.”', body_outline: '0:00 Frosted bottle in golden window light\n0:05 Cross out 4 unnecessary bottles\n0:12 Single dropper application macro\n0:20 14-day hydration readout', cta_text: 'Try our 2-step starter kit risk-free.' },
  { id: 'tpl-4', title: 'Stack Collapse SaaS Demo', niche: 'SaaS', format: 'Tool Stack', views: '22.1M', retention_pct: 69, duration_sec: 28, hook_text: '“I cancelled 4 pricey tools and replaced them in 90 seconds.”', body_outline: '0:00 Show 4 monthly invoice totals\n0:06 Screen punch-in to single dashboard\n0:16 Live automation trigger running\n0:23 Time + dollars saved tally', cta_text: 'Comment STACK for the free template.' },
  { id: 'tpl-5', title: '400 Launch Orders ASMR Pack', niche: 'E-commerce', format: 'ASMR Dispatch', views: '19.4M', retention_pct: 66, duration_sec: 21, hook_text: '“Packing 400 launch orders from my living room before 6pm.”', body_outline: '0:00 Crisp tape rip & kraft box snap\n0:05 Tissue fold + handwritten card\n0:12 Speed-ramped stack of boxes\n0:18 Thank-you close', cta_text: 'Restock live now — tap shop.' },
  { id: 'tpl-6', title: 'Sub-25 5K Pacing Tweak', niche: 'Fitness', format: 'Biomechanics Tip', views: '15.8M', retention_pct: 68, duration_sec: 25, hook_text: '“Why runners are dropping 2 minutes off their 5K with this tweak.”', body_outline: '0:00 Sunrise bridge shoe lace-up\n0:05 Slow-mo cadence comparison\n0:14 Breathing & stride cue overlay\n0:21 Finish split screenshot', cta_text: 'Save this for tomorrow’s run.' },
];

async function pbkdf2Hex(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100_000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readEdge(): EdgeState {
  try {
    const raw = sessionStorage.getItem(EDGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    user: null,
    loggedIn: false,
    conversations: [],
    messages: [],
    templates: DEFAULT_TEMPLATES,
    scripts: [],
    competitors: [
      { id: 'c1', name: 'RoastClub', handle: '@roastclub.co', category: 'E-commerce', est_monthly_rev: '$175K/mo', top_hook: '“You’re burning $7/day when this takes 12 seconds”', top_views: '170M views' },
      { id: 'c2', name: 'CloudShelf', handle: '@cloudshelf', category: 'SaaS', est_monthly_rev: '$1.14M/mo', top_hook: '“How I hit my first $10k week without running ads”', top_views: '661M views' },
    ],
    creators: [
      { id: 'cr1', name: 'Maya', hairstyle: 'Long layers', hair_color: 'Cobalt tint', eye_color: 'Warm hazel', accessory: 'None', schedule_freq: 'Daily · 18:00' },
    ],
    posts: [],
    strategy: {
      workspace_name: 'My Studio',
      product_name: '',
      product_desc: '',
      target_audience: '',
      niche: 'Food & Cafe',
      cadence: '5 videos / week',
    },
    trialReels: [],
    vaultKeys: [],
    auditLogs: [],
  };
}

function writeEdge(st: EdgeState): void {
  sessionStorage.setItem(EDGE_KEY, JSON.stringify(st));
}

function addEdgeAudit(st: EdgeState, event: string, detail: string, severity = 'info'): void {
  st.auditLogs.unshift({
    id: crypto.randomUUID(),
    event,
    detail,
    ip: 'browser-edge',
    severity,
    created_at: new Date().toISOString(),
  });
}

const edgeMediaUrls = new Map<string, { asset: any; url: string }>();

export const api = {
  async getMe(): Promise<{ user: UserProfile | null; csrfToken: string | null }> {
    const mode = await detectBackend();
    if (mode === 'server') {
      const res = await apiFetch<{ user: UserProfile | null; csrfToken: string | null }>('/api/auth/me');
      setCsrfToken(res.csrfToken);
      return res;
    }
    const st = readEdge();
    if (!st.loggedIn || !st.user) return { user: null, csrfToken: null };
    const { pwHash: _p, salt: _s, ...pub } = st.user;
    return { user: pub, csrfToken: 'edge-session' };
  },

  async register(name: string, email: string, password: string): Promise<UserProfile> {
    if ((await detectBackend()) === 'server') {
      const res = await apiFetch<{ user: UserProfile; csrfToken: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setCsrfToken(res.csrfToken);
      return res.user;
    }
    const st = readEdge();
    const salt = crypto.randomUUID();
    const pwHash = await pbkdf2Hex(password, salt);
    const user: UserProfile = { id: crypto.randomUUID(), email, name, plan: 'Pro', credits: 2500 };
    const now = new Date().toISOString();
    st.user = { ...user, pwHash, salt };
    st.loggedIn = true;
    st.strategy = { ...st.strategy, workspace_name: `${name.split(' ')[0]}'s Studio` };
    st.scripts = [
      { id: crypto.randomUUID(), title: 'Launch Hero Hook — $7 vs $0.68 Ratio', niche: 'Food & Cafe', hook: 'You’re burning $7 every morning when this takes 12 seconds.', body: '0:00 Macro pour over crystal ice\n0:05 Show exact 2:1 ratio overlay\n0:12 Cost breakdown ($0.68 vs $7.20)', cta: 'Tap link in bio to grab our launch roast.', format: 'Cost Breakdown', duration_sec: 22, status: 'Ready to Film' },
    ];
    const convId = crypto.randomUUID();
    st.conversations = [{ id: convId, title: 'Welcome & launch strategy', created_at: now, updated_at: now }];
    st.messages = [
      { id: crypto.randomUUID(), conversation_id: convId, role: 'assistant', content: `Welcome to Klipilot, ${name}! You’re running in Cloud Edge mode (WebCrypto PBKDF2 + browser camera active). Run locally with Node 24 for persistent SQLite & FFmpeg MP4 rendering.`, created_at: now },
    ];
    st.posts = [
      { id: crypto.randomUUID(), title: 'Launch Hero Hook — $7 vs $0.68 Ratio', platform: 'TikTok + Reels', scheduled_for: new Date(Date.now() + 86400_000).toISOString().slice(0, 16), status: 'Pending Approval' },
    ];
    addEdgeAudit(st, 'ACCOUNT_CREATED', `Edge session initialized (${email}) via PBKDF2`);
    writeEdge(st);
    return user;
  },

  async login(email: string, password: string): Promise<UserProfile> {
    if ((await detectBackend()) === 'server') {
      const res = await apiFetch<{ user: UserProfile; csrfToken: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCsrfToken(res.csrfToken);
      return res.user;
    }
    const st = readEdge();
    if (!st.user || st.user.email.toLowerCase() !== email.toLowerCase()) {
      throw new Error('No browser-edge session found for that email. Create a workspace account first.');
    }
    const check = await pbkdf2Hex(password, st.user.salt);
    if (check !== st.user.pwHash) throw new Error('Invalid email or password.');
    st.loggedIn = true;
    addEdgeAudit(st, 'LOGIN_SUCCESS', 'Signed in via PBKDF2 verification');
    writeEdge(st);
    const { pwHash: _p, salt: _s, ...pub } = st.user;
    return pub;
  },

  async logout(): Promise<void> {
    if ((await detectBackend()) === 'server') {
      await apiFetch('/api/auth/logout', { method: 'POST', body: '{}' });
      setCsrfToken(null);
      return;
    }
    const st = readEdge();
    st.loggedIn = false;
    writeEdge(st);
  },

  async getConversations() {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ conversations: { id: string; title: string; created_at: string; updated_at: string }[] }>('/api/copilot/conversations');
    }
    return { conversations: readEdge().conversations };
  },

  async getCopilotMessages(conversationId?: string) {
    if ((await detectBackend()) === 'server') {
      const qs = conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '';
      return apiFetch<{ messages: any[] }>(`/api/copilot/messages${qs}`);
    }
    const msgs = readEdge().messages;
    return { messages: conversationId ? msgs.filter((m) => m.conversation_id === conversationId) : msgs };
  },

  async sendCopilotMessage(content: string, conversationId?: string) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<any>('/api/copilot/messages', { method: 'POST', body: JSON.stringify({ content, conversationId }) });
    }
    const st = readEdge();
    const now = new Date().toISOString();
    let cid = conversationId || '';
    if (!cid) {
      cid = crypto.randomUUID();
      st.conversations.unshift({ id: cid, title: content.slice(0, 48), created_at: now, updated_at: now });
    }
    const userMessage = { id: crypto.randomUUID(), conversation_id: cid, role: 'user', content, created_at: now };
    st.messages.push(userMessage);
    const lower = content.toLowerCase();
    let reply = 'Try asking: "Find hooks for skincare", "Write a script for iced coffee", or "Check credits".';
    if (lower.includes('credit')) {
      reply = `You have **${st.user?.credits ?? 2500} credits** remaining on your **Pro** plan.`;
    } else if (lower.includes('find') || lower.includes('hook') || lower.includes('viral') || lower.includes('analyse') || lower.includes('analyze') || lower.includes('instagram') || lower.includes('tiktok')) {
      const top = st.templates.slice(0, 3);
      reply = `Top viral formats matched:\n${top.map((t, i) => `${i + 1}. **${t.title}** (${t.views}) — ${t.hook_text}`).join('\n')}`;
    } else if (lower.includes('write') || lower.includes('script')) {
      const topic = content.replace(/^(write|create|make)\s+(a\s+)?(script\s+)?(for|about)?\s*/i, '').trim() || 'your brand';
      const sc = { id: crypto.randomUUID(), title: `${topic} · Founder POV`, niche: 'Custom', hook: `3 things I wish I knew before building around ${topic}.`, body: `0:00 Tight eye-level opener\n0:06 Lesson #1: What actually kept retention at 70%\n0:16 Lesson #2: Fast visual proof`, cta: 'Tap link in bio to try it.', format: 'Founder POV', duration_sec: 24, status: 'Ready to Film' };
      st.scripts.unshift(sc);
      if (st.user) st.user.credits = Math.max(0, st.user.credits - 7);
      reply = `Saved **"${sc.title}"** to Script Studio (−7 credits).\n**Hook:** ${sc.hook}`;
    } else if (lower.includes('spy') || lower.includes('competitor')) {
      reply = st.competitors.map((c) => `• **${c.name}** (${c.handle}) — ${c.est_monthly_rev}: ${c.top_hook}`).join('\n');
    }
    const assistantMessage = { id: crypto.randomUUID(), conversation_id: cid, role: 'assistant', content: reply, created_at: new Date().toISOString() };
    st.messages.push(assistantMessage);
    writeEdge(st);
    return { conversationId: cid, userMessage, assistantMessage, credits: st.user?.credits ?? 2500 };
  },

  async getStrategy() {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ strategy: any }>('/api/strategy');
    }
    return { strategy: readEdge().strategy };
  },

  async saveStrategy(payload: { workspaceName: string; productName: string; productDesc: string; targetAudience: string; niche: string; cadence: string }) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ strategy: any }>('/api/strategy', { method: 'POST', body: JSON.stringify(payload) });
    }
    const st = readEdge();
    st.strategy = {
      workspace_name: payload.workspaceName,
      product_name: payload.productName,
      product_desc: payload.productDesc,
      target_audience: payload.targetAudience,
      niche: payload.niche,
      cadence: payload.cadence,
    };
    writeEdge(st);
    return { strategy: st.strategy };
  },

  async getTrialReels() {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ batches: any[] }>('/api/trial-reels');
    }
    return { batches: readEdge().trialReels };
  },

  async generateTrialReels(topic: string) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ batch: any }>('/api/trial-reels/generate', { method: 'POST', body: JSON.stringify({ topic }) });
    }
    const st = readEdge();
    const batch = {
      id: crypto.randomUUID(),
      topic,
      variants: [
        { id: 'A', angle: 'Contrarian Myth', hook: `Stop doing ${topic} the slow way—here’s why top creators switched.`, holdScore: '96%', visualCue: 'Close-up interruption + red X cut' },
        { id: 'B', angle: 'Cost / Time Reveal', hook: `You’re spending 5x too much on ${topic} when this takes 12 seconds.`, holdScore: '93%', visualCue: 'Split price overlay on frame 1' },
        { id: 'C', angle: 'POV Curiosity', hook: `POV: You finally tested ${topic} after seeing it everywhere.`, holdScore: '91%', visualCue: 'Handheld natural window light' },
        { id: 'D', angle: '3-Step Listicle', hook: `3 things I wish someone told me before buying ${topic}.`, holdScore: '89%', visualCue: 'Fast 1.2s cut pace synced to beat' },
      ],
      created_at: new Date().toISOString(),
    };
    st.trialReels.unshift(batch);
    writeEdge(st);
    return { batch };
  },

  async getLibrary(q = '', niche = 'All') {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ templates: any[] }>(`/api/library?q=${encodeURIComponent(q)}&niche=${encodeURIComponent(niche)}`);
    }
    const ql = q.toLowerCase();
    const list = readEdge().templates.filter((t) => (niche === 'All' || t.niche === niche) && (!ql || t.title.toLowerCase().includes(ql) || t.hook_text.toLowerCase().includes(ql)));
    return { templates: list };
  },

  saveTemplate: (payload: any) => apiFetch('/api/library', { method: 'POST', body: JSON.stringify(payload) }),

  async getScripts() {
    if ((await detectBackend()) === 'server') return apiFetch<{ scripts: any[] }>('/api/scripts');
    return { scripts: readEdge().scripts };
  },

  async generateScript(payload: { topic: string; niche: string; format?: string }) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ script: any; engine: string; credits: number }>('/api/scripts/generate', { method: 'POST', body: JSON.stringify(payload) });
    }
    const st = readEdge();
    const sc = { id: crypto.randomUUID(), title: `${payload.topic.slice(0, 42)} · Cost Breakdown`, niche: payload.niche, hook: `You’re overpaying every week on ${payload.topic} when this 15s method works better.`, body: `0:00 Hold up everyday option\n0:05 Snap transition to streamlined setup\n0:13 Side-by-side result`, cta: 'Tap link in bio to try it.', format: 'Cost Breakdown', duration_sec: 22, status: 'Ready to Film' };
    st.scripts.unshift(sc);
    if (st.user) st.user.credits = Math.max(0, st.user.credits - 7);
    writeEdge(st);
    return { script: sc, engine: 'klipra-pattern-engine', credits: st.user?.credits ?? 2500 };
  },

  async createScript(payload: any) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ script: any }>('/api/scripts', { method: 'POST', body: JSON.stringify(payload) });
    }
    const st = readEdge();
    const sc = { id: crypto.randomUUID(), duration_sec: payload.durationSec ?? 24, status: 'Ready to Film', ...payload };
    st.scripts.unshift(sc);
    writeEdge(st);
    return { script: sc };
  },

  async updateScript(id: string, payload: any) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ script: any }>(`/api/scripts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
    }
    const st = readEdge();
    st.scripts = st.scripts.map((s) => (s.id === id ? { ...s, ...payload } : s));
    writeEdge(st);
    return { script: st.scripts.find((s) => s.id === id) };
  },

  async deleteScript(id: string) {
    if ((await detectBackend()) === 'server') return apiFetch(`/api/scripts/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
    const st = readEdge();
    st.scripts = st.scripts.filter((s) => s.id !== id);
    writeEdge(st);
    return { ok: true };
  },

  async getCompetitors() {
    if ((await detectBackend()) === 'server') return apiFetch<{ competitors: any[] }>('/api/competitors');
    return { competitors: readEdge().competitors };
  },

  async addCompetitor(payload: any) {
    if ((await detectBackend()) === 'server') return apiFetch<{ competitor: any }>('/api/competitors', { method: 'POST', body: JSON.stringify(payload) });
    const st = readEdge();
    const c = { id: crypto.randomUUID(), name: payload.name, handle: payload.handle, category: payload.category, est_monthly_rev: payload.estMonthlyRev, top_hook: payload.topHook, top_views: payload.topViews };
    st.competitors.unshift(c);
    writeEdge(st);
    return { competitor: c };
  },

  async deleteCompetitor(id: string) {
    if ((await detectBackend()) === 'server') return apiFetch(`/api/competitors/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
    const st = readEdge();
    st.competitors = st.competitors.filter((x) => x.id !== id);
    writeEdge(st);
    return { ok: true };
  },

  async getCreators() {
    if ((await detectBackend()) === 'server') return apiFetch<{ creators: any[]; posts: any[] }>('/api/creators');
    const st = readEdge();
    return { creators: st.creators, posts: st.posts };
  },

  async createCreator(payload: any) {
    if ((await detectBackend()) === 'server') return apiFetch<{ creator: any }>('/api/creators', { method: 'POST', body: JSON.stringify(payload) });
    const st = readEdge();
    const cr = { id: crypto.randomUUID(), name: payload.name, hairstyle: payload.hairstyle, hair_color: payload.hairColor, schedule_freq: 'Daily · 18:00' };
    st.creators.unshift(cr);
    writeEdge(st);
    return { creator: cr };
  },

  async createPost(payload: any) {
    if ((await detectBackend()) === 'server') return apiFetch<{ post: any }>('/api/posts', { method: 'POST', body: JSON.stringify(payload) });
    const st = readEdge();
    const p = { id: crypto.randomUUID(), title: payload.title, platform: payload.platform, scheduled_for: payload.scheduledFor, status: 'Pending Approval' };
    st.posts.push(p);
    writeEdge(st);
    return { post: p };
  },

  async updatePostStatus(id: string, status: string) {
    if ((await detectBackend()) === 'server') return apiFetch<{ post: any }>(`/api/posts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    const st = readEdge();
    st.posts = st.posts.map((p) => (p.id === id ? { ...p, status } : p));
    writeEdge(st);
    return { post: st.posts.find((p) => p.id === id) };
  },

  async deletePost(id: string) {
    if ((await detectBackend()) === 'server') return apiFetch(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
    const st = readEdge();
    st.posts = st.posts.filter((p) => p.id !== id);
    writeEdge(st);
    return { ok: true };
  },

  async getMedia() {
    if ((await detectBackend()) === 'server') return apiFetch<{ assets: any[] }>('/api/media');
    return { assets: Array.from(edgeMediaUrls.values()).map((v) => v.asset) };
  },

  async uploadMedia(blob: Blob, filename: string, scriptId?: string): Promise<any> {
    if ((await detectBackend()) === 'server') {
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
    }
    const id = crypto.randomUUID();
    const url = URL.createObjectURL(blob);
    const asset = { id, original_name: filename, mime_type: blob.type || 'video/webm', bytes: blob.size, kind: 'browser-take', blobUrl: url };
    edgeMediaUrls.set(id, { asset, url });
    return { asset };
  },

  getMediaStreamUrl(asset: any): string {
    if (asset?.blobUrl) return asset.blobUrl;
    return `/api/media/${encodeURIComponent(asset.id)}/stream`;
  },

  async renderMedia(id: string, payload: { verticalCrop: boolean; trimStartSec: number; maxDurationSec: number; captionText: string }) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ asset: any }>(`/api/media/${encodeURIComponent(id)}/render`, { method: 'POST', body: JSON.stringify(payload) });
    }
    throw new Error('Server-side FFmpeg rendering requires the local Node server (npm start). On Vercel Edge you can still preview & download raw WebM takes directly.');
  },

  async deleteMedia(id: string) {
    if ((await detectBackend()) === 'server') return apiFetch(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
    const entry = edgeMediaUrls.get(id);
    if (entry) URL.revokeObjectURL(entry.url);
    edgeMediaUrls.delete(id);
    return { ok: true };
  },

  async getVault() {
    if ((await detectBackend()) === 'server') return apiFetch<{ keys: { provider: string; key_hint: string; updated_at: string }[] }>('/api/vault');
    return { keys: readEdge().vaultKeys };
  },

  async saveVaultKey(provider: 'openai' | 'gemini', apiKey: string) {
    if ((await detectBackend()) === 'server') {
      return apiFetch<{ provider: string; key_hint: string; updated_at: string }>('/api/vault', { method: 'POST', body: JSON.stringify({ provider, apiKey }) });
    }
    const st = readEdge();
    const hint = apiKey.length > 8 ? `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}` : '••••••••';
    const entry = { provider, key_hint: hint, updated_at: new Date().toISOString() };
    st.vaultKeys = [...st.vaultKeys.filter((k) => k.provider !== provider), entry];
    addEdgeAudit(st, 'VAULT_KEY_STORED', `Masked ${provider} key (${hint}) stored in browser-edge state`);
    writeEdge(st);
    return entry;
  },

  async deleteVaultKey(provider: string) {
    if ((await detectBackend()) === 'server') return apiFetch(`/api/vault/${encodeURIComponent(provider)}`, { method: 'DELETE', body: '{}' });
    const st = readEdge();
    st.vaultKeys = st.vaultKeys.filter((k) => k.provider !== provider);
    writeEdge(st);
    return { ok: true };
  },

  async getSecurityOverview() {
    if ((await detectBackend()) === 'server') return apiFetch<{ sessions: any[]; auditLogs: any[] }>('/api/security/overview');
    const st = readEdge();
    return {
      sessions: [{ idPrefix: 'edge-local', isCurrent: true, userAgent: navigator.userAgent.slice(0, 80), ip: 'browser-edge' }],
      auditLogs: st.auditLogs,
    };
  },

  async revokeOtherSessions() {
    if ((await detectBackend()) === 'server') return apiFetch('/api/security/revoke-others', { method: 'POST', body: '{}' });
    return { ok: true };
  },
};
