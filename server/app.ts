import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { db, logAudit, seedUserWorkspace, UPLOADS_DIR } from './db.ts';
import { generateViralScript, runCopilotCommand } from './aiEngine.ts';
import { renderVideoWithFfmpeg } from './ffmpegService.ts';
import {
  constantTimeEqual,
  createRateLimiter,
  encryptSecret,
  generateOpaqueToken,
  getClientIp,
  hashPassword,
  hashToken,
  maskSecret,
  parseCookies,
  safeResolveInside,
  sanitizeHttpUrl,
  securityHeaders,
  verifyPassword,
  verifyVideoMagicBytes,
} from './security.ts';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  plan: string;
  credits: number;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
  csrfToken?: string;
  sessionHash?: string;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const COOKIE_NAME = 'klipra_sid';

function setSessionCookie(res: Response, rawToken: string, req: Request): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecure) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin) return true; // Non-browser curl/API or same-origin navigation without Origin
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

function attachSession(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req);
  const raw = cookies[COOKIE_NAME];
  if (!raw) {
    next();
    return;
  }
  const tokenHash = hashToken(raw);
  const now = Date.now();
  const row = db
    .prepare(
      `SELECT s.token_hash, s.csrf_token, s.expires_at, u.id, u.email, u.name, u.plan, u.credits
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        token_hash: string;
        csrf_token: string;
        expires_at: number;
        id: string;
        email: string;
        name: string;
        plan: string;
        credits: number;
      }
    | undefined;

  if (!row || row.expires_at < now) {
    if (row) {
      db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    }
    next();
    return;
  }

  db.prepare(`UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?`).run(
    new Date().toISOString(),
    tokenHash
  );

  req.authUser = {
    id: row.id,
    email: row.email,
    name: row.name,
    plan: row.plan,
    credits: row.credits,
  };
  req.csrfToken = row.csrf_token;
  req.sessionHash = tokenHash;
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || !req.csrfToken) {
    res.status(401).json({ error: 'Authentication required', code: 'UNAUTHENTICATED' });
    return;
  }
  next();
}

function requireCsrf(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!verifySameOrigin(req)) {
    logAudit(req.authUser?.id ?? null, 'CSRF_ORIGIN_BLOCKED', req.path, getClientIp(req), 'critical');
    res.status(403).json({ error: 'Cross-origin request blocked', code: 'CSRF_ORIGIN' });
    return;
  }
  const headerToken = String(req.headers['x-csrf-token'] ?? '');
  if (!req.csrfToken || !headerToken || !constantTimeEqual(req.csrfToken, headerToken)) {
    logAudit(req.authUser?.id ?? null, 'CSRF_TOKEN_INVALID', req.path, getClientIp(req), 'critical');
    res.status(403).json({ error: 'Invalid or missing CSRF token', code: 'CSRF_INVALID' });
    return;
  }
  next();
}

export function createApp(staticDir?: string) {
  const app = express();
  app.set('trust proxy', false);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(attachSession);

  const authLimiter = createRateLimiter({ name: 'auth', windowMs: 5 * 60_000, maxRequests: 20 });
  const aiLimiter = createRateLimiter({ name: 'ai', windowMs: 60_000, maxRequests: 30 });
  const uploadLimiter = createRateLimiter({ name: 'upload', windowMs: 5 * 60_000, maxRequests: 15 });

  // Raw body route for media upload BEFORE express.json so binary payloads stay intact
  app.post(
    '/api/media/upload',
    uploadLimiter,
    requireAuth,
    requireCsrf,
    express.raw({
      type: ['video/webm', 'video/mp4', 'application/octet-stream'],
      limit: '40mb',
    }),
    (req: AuthedRequest, res: Response) => {
      const user = req.authUser!;
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length < 32) {
        res.status(400).json({ error: 'Empty or invalid media upload' });
        return;
      }

      const detectedMime = verifyVideoMagicBytes(body);
      if (!detectedMime) {
        logAudit(user.id, 'UPLOAD_REJECTED', 'Invalid video magic bytes', getClientIp(req), 'warn');
        res.status(415).json({ error: 'Unsupported file signature. Only WebM or MP4/MOV video files are allowed.' });
        return;
      }

      const rawName = String(req.headers['x-file-name'] ?? 'recording.webm');
      const cleanOrig = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'take.webm';
      const ext = detectedMime === 'video/webm' ? '.webm' : '.mp4';
      const storedName = `${crypto.randomUUID()}${ext}`;
      const userDir = safeResolveInside(UPLOADS_DIR, user.id);
      fs.mkdirSync(userDir, { recursive: true });
      const targetPath = safeResolveInside(userDir, storedName);
      fs.writeFileSync(targetPath, body);

      const scriptId = typeof req.headers['x-script-id'] === 'string'
        ? req.headers['x-script-id'].slice(0, 64)
        : null;
      const assetId = crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO media_assets (id, user_id, filename, original_name, mime_type, bytes, kind, script_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'raw', ?, ?)`
      ).run(assetId, user.id, storedName, cleanOrig, detectedMime, body.length, scriptId, now);

      logAudit(user.id, 'MEDIA_UPLOADED', `${cleanOrig} (${body.length} bytes)`, getClientIp(req), 'info');
      res.status(201).json({
        asset: {
          id: assetId,
          originalName: cleanOrig,
          mimeType: detectedMime,
          bytes: body.length,
          kind: 'raw',
          createdAt: now,
        },
      });
    }
  );

  // Strict JSON body limit for all remaining API routes
  app.use('/api', express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  // ===== Auth Routes =====
  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    if (!req.authUser) {
      res.json({ user: null, csrfToken: null });
      return;
    }
    res.json({ user: req.authUser, csrfToken: req.csrfToken });
  });

  const registerSchema = z.object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
  });

  app.post('/api/auth/register', authLimiter, (req: AuthedRequest, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin request blocked' });
      return;
    }
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid name, email, and password (8+ chars).' });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const pwHash = hashPassword(parsed.data.password);

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, plan, credits, created_at)
       VALUES (?, ?, ?, ?, 'Pro', 2500, ?)`
    ).run(userId, email, parsed.data.name, pwHash, now);

    seedUserWorkspace(userId, parsed.data.name);

    const rawSid = generateOpaqueToken(32);
    const sidHash = hashToken(rawSid);
    const csrf = generateOpaqueToken(24);
    db.prepare(
      `INSERT INTO sessions (token_hash, user_id, csrf_token, user_agent, ip, expires_at, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sidHash,
      userId,
      csrf,
      String(req.headers['user-agent'] ?? 'unknown').slice(0, 180),
      getClientIp(req),
      Date.now() + SESSION_TTL_MS,
      now,
      now
    );

    logAudit(userId, 'ACCOUNT_CREATED', `Account registered (${email})`, getClientIp(req), 'info');
    setSessionCookie(res, rawSid, req);
    res.status(201).json({
      user: { id: userId, email, name: parsed.data.name, plan: 'Pro', credits: 2500 },
      csrfToken: csrf,
    });
  });

  const loginSchema = z.object({
    email: z.string().trim().email().max(120),
    password: z.string().min(1).max(128),
  });

  app.post('/api/auth/login', authLimiter, (req: AuthedRequest, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin request blocked' });
      return;
    }
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid email or password format.' });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const user = db
      .prepare(
        `SELECT id, email, name, password_hash, plan, credits, failed_attempts, locked_until
         FROM users WHERE email = ?`
      )
      .get(email) as
      | {
          id: string;
          email: string;
          name: string;
          password_hash: string;
          plan: string;
          credits: number;
          failed_attempts: number;
          locked_until: number | null;
        }
      | undefined;

    if (!user) {
      // Constant-work scrypt check against dummy hash to prevent timing user-enumeration
      verifyPassword(parsed.data.password, hashPassword('dummy-timing-guard'));
      logAudit(null, 'LOGIN_FAILED', `Unknown email attempt (${email})`, getClientIp(req), 'warn');
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.locked_until && user.locked_until > Date.now()) {
      const mins = Math.ceil((user.locked_until - Date.now()) / 60_000);
      res.status(423).json({
        error: `Account temporarily locked after repeated failures. Try again in ${mins} min.`,
      });
      return;
    }

    if (!verifyPassword(parsed.data.password, user.password_hash)) {
      const nextFails = (user.failed_attempts ?? 0) + 1;
      const lockUntil = nextFails >= 5 ? Date.now() + 5 * 60_000 : null;
      db.prepare(`UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?`).run(
        nextFails,
        lockUntil,
        user.id
      );
      logAudit(
        user.id,
        lockUntil ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        `Failed password attempt #${nextFails}`,
        getClientIp(req),
        lockUntil ? 'critical' : 'warn'
      );
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    db.prepare(`UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?`).run(user.id);

    const rawSid = generateOpaqueToken(32);
    const sidHash = hashToken(rawSid);
    const csrf = generateOpaqueToken(24);
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO sessions (token_hash, user_id, csrf_token, user_agent, ip, expires_at, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sidHash,
      user.id,
      csrf,
      String(req.headers['user-agent'] ?? 'unknown').slice(0, 180),
      getClientIp(req),
      Date.now() + SESSION_TTL_MS,
      now,
      now
    );

    logAudit(user.id, 'LOGIN_SUCCESS', 'Signed in via scrypt verification', getClientIp(req), 'info');
    setSessionCookie(res, rawSid, req);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        plan: user.plan,
        credits: user.credits,
      },
      csrfToken: csrf,
    });
  });

  app.post('/api/auth/logout', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    if (req.sessionHash) {
      db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(req.sessionHash);
    }
    logAudit(req.authUser!.id, 'LOGOUT', 'Session terminated', getClientIp(req), 'info');
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // ===== Copilot Chat & Past Conversations =====
  app.get('/api/copilot/conversations', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT id, title, created_at, updated_at FROM chat_conversations
         WHERE user_id = ? ORDER BY updated_at DESC LIMIT 40`
      )
      .all(req.authUser!.id);
    res.json({ conversations: rows });
  });

  app.get('/api/copilot/messages', requireAuth, (req: AuthedRequest, res: Response) => {
    const convId = typeof req.query.conversationId === 'string' ? req.query.conversationId : '';
    const rows = convId
      ? db
          .prepare(
            `SELECT id, conversation_id, role, content, meta_json, created_at FROM chat_messages
             WHERE user_id = ? AND conversation_id = ? ORDER BY created_at ASC LIMIT 100`
          )
          .all(req.authUser!.id, convId)
      : db
          .prepare(
            `SELECT id, conversation_id, role, content, meta_json, created_at FROM chat_messages
             WHERE user_id = ? ORDER BY created_at ASC LIMIT 100`
          )
          .all(req.authUser!.id);
    res.json({ messages: rows });
  });

  app.post(
    '/api/copilot/messages',
    aiLimiter,
    requireAuth,
    requireCsrf,
    async (req: AuthedRequest, res: Response) => {
      const parsed = z
        .object({
          content: z.string().trim().min(1).max(800),
          conversationId: z.string().max(64).optional(),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      const user = req.authUser!;
      const now = new Date().toISOString();

      let convId = parsed.data.conversationId || '';
      if (convId) {
        const owns = db
          .prepare(`SELECT id FROM chat_conversations WHERE id = ? AND user_id = ?`)
          .get(convId, user.id);
        if (!owns) convId = '';
      }
      if (!convId) {
        convId = crypto.randomUUID();
        const title = parsed.data.content.slice(0, 48);
        db.prepare(
          `INSERT INTO chat_conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
        ).run(convId, user.id, title, now, now);
      } else {
        db.prepare(`UPDATE chat_conversations SET updated_at = ? WHERE id = ?`).run(now, convId);
      }

      const userMsgId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO chat_messages (id, user_id, conversation_id, role, content, meta_json, created_at)
         VALUES (?, ?, ?, 'user', ?, NULL, ?)`
      ).run(userMsgId, user.id, convId, parsed.data.content, now);

      const outcome = await runCopilotCommand(user.id, parsed.data.content);
      const replyTime = new Date(Date.now() + 10).toISOString();
      const botId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO chat_messages (id, user_id, conversation_id, role, content, meta_json, created_at)
         VALUES (?, ?, ?, 'assistant', ?, ?, ?)`
      ).run(
        botId,
        user.id,
        convId,
        outcome.reply,
        outcome.action ? JSON.stringify(outcome.action) : null,
        replyTime
      );

      const updatedUser = db
        .prepare(`SELECT credits FROM users WHERE id = ?`)
        .get(user.id) as { credits: number };

      res.json({
        conversationId: convId,
        userMessage: { id: userMsgId, conversation_id: convId, role: 'user', content: parsed.data.content, created_at: now },
        assistantMessage: {
          id: botId,
          conversation_id: convId,
          role: 'assistant',
          content: outcome.reply,
          meta_json: outcome.action ? JSON.stringify(outcome.action) : null,
          created_at: replyTime,
        },
        credits: updatedUser.credits,
      });
    }
  );

  // ===== Content Strategy & Product Context =====
  app.get('/api/strategy', requireAuth, (req: AuthedRequest, res: Response) => {
    let row = db
      .prepare(`SELECT * FROM content_strategy WHERE user_id = ?`)
      .get(req.authUser!.id);
    if (!row) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO content_strategy (user_id, workspace_name, product_name, product_desc, target_audience, niche, cadence, updated_at)
         VALUES (?, ?, '', '', '', 'Food & Cafe', '5 videos / week', ?)`
      ).run(req.authUser!.id, `${req.authUser!.name.split(' ')[0]}'s Studio`, now);
      row = db.prepare(`SELECT * FROM content_strategy WHERE user_id = ?`).get(req.authUser!.id);
    }
    res.json({ strategy: row });
  });

  app.post('/api/strategy', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      workspaceName: z.string().trim().min(1).max(60),
      productName: z.string().trim().max(80).default(''),
      productDesc: z.string().trim().max(400).default(''),
      targetAudience: z.string().trim().max(160).default(''),
      niche: z.string().trim().min(2).max(60).default('Food & Cafe'),
      cadence: z.string().trim().max(50).default('5 videos / week'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid content strategy fields.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO content_strategy (user_id, workspace_name, product_name, product_desc, target_audience, niche, cadence, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         workspace_name = excluded.workspace_name,
         product_name = excluded.product_name,
         product_desc = excluded.product_desc,
         target_audience = excluded.target_audience,
         niche = excluded.niche,
         cadence = excluded.cadence,
         updated_at = excluded.updated_at`
    ).run(
      req.authUser!.id,
      parsed.data.workspaceName,
      parsed.data.productName,
      parsed.data.productDesc,
      parsed.data.targetAudience,
      parsed.data.niche,
      parsed.data.cadence,
      now
    );
    const updated = db.prepare(`SELECT * FROM content_strategy WHERE user_id = ?`).get(req.authUser!.id);
    res.json({ strategy: updated });
  });

  // ===== Trial Reel Generator (Multi-Hook A/B Variants) =====
  app.get('/api/trial-reels', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT * FROM trial_reels WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
      .all(req.authUser!.id) as { id: string; topic: string; variants_json: string; created_at: string }[];
    res.json({
      batches: rows.map((r) => ({
        id: r.id,
        topic: r.topic,
        variants: JSON.parse(r.variants_json),
        created_at: r.created_at,
      })),
    });
  });

  app.post('/api/trial-reels/generate', aiLimiter, requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({ topic: z.string().trim().min(2).max(140) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a topic or product to generate Trial Reels.' });
      return;
    }
    const t = parsed.data.topic;
    const variants = [
      { id: 'A', angle: 'Contrarian Myth', hook: `Stop doing ${t} the slow way—here’s why top creators switched.`, holdScore: '96%', visualCue: 'Close-up interruption + red X cut' },
      { id: 'B', angle: 'Cost / Time Reveal', hook: `You’re spending 5x too much on ${t} when this takes 12 seconds.`, holdScore: '93%', visualCue: 'Split price overlay on frame 1' },
      { id: 'C', angle: 'POV Curiosity', hook: `POV: You finally tested ${t} after seeing it everywhere.`, holdScore: '91%', visualCue: 'Handheld natural window light' },
      { id: 'D', angle: '3-Step Listicle', hook: `3 things I wish someone told me before buying ${t}.`, holdScore: '89%', visualCue: 'Fast 1.2s cut pace synced to beat' },
    ];
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO trial_reels (id, user_id, topic, variants_json, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run(id, req.authUser!.id, t, JSON.stringify(variants), now);
    res.status(201).json({ batch: { id, topic: t, variants, created_at: now } });
  });

  // ===== Viral Library =====
  app.get('/api/library', requireAuth, (req: AuthedRequest, res: Response) => {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const niche = String(req.query.niche ?? 'All');
    const rows = db
      .prepare(
        `SELECT * FROM viral_templates
         WHERE is_custom = 0 OR user_id = ?
         ORDER BY retention_pct DESC`
      )
      .all(req.authUser!.id) as Record<string, unknown>[];

    const filtered = rows.filter((r) => {
      const matchesNiche = niche === 'All' || r.niche === niche;
      const matchesQ =
        !q ||
        String(r.title).toLowerCase().includes(q) ||
        String(r.hook_text).toLowerCase().includes(q) ||
        String(r.format).toLowerCase().includes(q) ||
        String(r.niche).toLowerCase().includes(q);
      return matchesNiche && matchesQ;
    });
    res.json({ templates: filtered });
  });

  app.post('/api/library', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      title: z.string().trim().min(3).max(90),
      niche: z.string().trim().min(2).max(40),
      format: z.string().trim().min(2).max(40),
      views: z.string().trim().min(1).max(20),
      hookText: z.string().trim().min(5).max(240),
      bodyOutline: z.string().trim().min(5).max(800),
      ctaText: z.string().trim().min(2).max(160),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all template fields.' });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO viral_templates
         (id, title, niche, format, views, retention_pct, duration_sec, hook_text, body_outline, cta_text, pace_bpm, theme, is_custom, user_id, created_at)
       VALUES (?, ?, ?, ?, ?, 70, 24, ?, ?, ?, 120, 'studio', 1, ?, ?)`
    ).run(
      id,
      parsed.data.title,
      parsed.data.niche,
      parsed.data.format,
      parsed.data.views,
      parsed.data.hookText,
      parsed.data.bodyOutline,
      parsed.data.ctaText,
      req.authUser!.id,
      now
    );
    res.status(201).json({ id });
  });

  // ===== Scripts CRUD & AI Generation =====
  app.get('/api/scripts', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT * FROM scripts WHERE user_id = ? ORDER BY updated_at DESC`)
      .all(req.authUser!.id);
    res.json({ scripts: rows });
  });

  app.post('/api/scripts/generate', aiLimiter, requireAuth, requireCsrf, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      topic: z.string().trim().min(2).max(160),
      niche: z.string().trim().min(2).max(60),
      format: z.string().trim().max(50).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid topic and niche.' });
      return;
    }
    const user = req.authUser!;
    if (user.credits < 7) {
      res.status(402).json({ error: 'Insufficient credits (7 credits required per script).' });
      return;
    }

    const gen = await generateViralScript(user.id, parsed.data.topic, parsed.data.niche, parsed.data.format);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO scripts (id, user_id, title, niche, hook, body, cta, format, duration_sec, status, source_template_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Ready to Film', NULL, ?, ?)`
    ).run(id, user.id, gen.title, gen.niche, gen.hook, gen.body, gen.cta, gen.format, gen.durationSec, now, now);

    db.prepare(`UPDATE users SET credits = MAX(0, credits - 7) WHERE id = ?`).run(user.id);
    const nextUser = db.prepare(`SELECT credits FROM users WHERE id = ?`).get(user.id) as { credits: number };
    const created = db.prepare(`SELECT * FROM scripts WHERE id = ?`).get(id);
    res.status(201).json({ script: created, engine: gen.engine, credits: nextUser.credits });
  });

  app.post('/api/scripts', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(100),
      niche: z.string().trim().min(2).max(60),
      hook: z.string().trim().min(2).max(300),
      body: z.string().trim().min(2).max(2000),
      cta: z.string().trim().min(2).max(240),
      format: z.string().trim().min(2).max(50),
      durationSec: z.number().int().min(5).max(180).default(24),
      sourceTemplateId: z.string().max(64).nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid script fields.' });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO scripts (id, user_id, title, niche, hook, body, cta, format, duration_sec, status, source_template_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Ready to Film', ?, ?, ?)`
    ).run(
      id,
      req.authUser!.id,
      parsed.data.title,
      parsed.data.niche,
      parsed.data.hook,
      parsed.data.body,
      parsed.data.cta,
      parsed.data.format,
      parsed.data.durationSec,
      parsed.data.sourceTemplateId ?? null,
      now,
      now
    );
    const created = db.prepare(`SELECT * FROM scripts WHERE id = ?`).get(id);
    res.status(201).json({ script: created });
  });

  app.patch('/api/scripts/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(100).optional(),
      hook: z.string().trim().min(2).max(300).optional(),
      body: z.string().trim().min(2).max(2000).optional(),
      cta: z.string().trim().min(2).max(240).optional(),
      status: z.enum(['Draft', 'Ready to Film', 'Filmed', 'Posted']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid script update.' });
      return;
    }
    const existing = db
      .prepare(`SELECT * FROM scripts WHERE id = ? AND user_id = ?`)
      .get(req.params.id, req.authUser!.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Script not found.' });
      return;
    }
    db.prepare(
      `UPDATE scripts SET title = ?, hook = ?, body = ?, cta = ?, status = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    ).run(
      parsed.data.title ?? existing.title,
      parsed.data.hook ?? existing.hook,
      parsed.data.body ?? existing.body,
      parsed.data.cta ?? existing.cta,
      parsed.data.status ?? existing.status,
      new Date().toISOString(),
      req.params.id,
      req.authUser!.id
    );
    const updated = db.prepare(`SELECT * FROM scripts WHERE id = ?`).get(req.params.id);
    res.json({ script: updated });
  });

  app.delete('/api/scripts/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    db.prepare(`DELETE FROM scripts WHERE id = ? AND user_id = ?`).run(
      req.params.id,
      req.authUser!.id
    );
    res.json({ ok: true });
  });

  // ===== Competitor Spy =====
  app.get('/api/competitors', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT * FROM competitors WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.authUser!.id);
    res.json({ competitors: rows });
  });

  app.post('/api/competitors', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(60),
      handle: z.string().trim().min(2).max(50),
      url: z.string().trim().max(240).optional().default(''),
      category: z.enum(['SaaS', 'E-commerce', 'Consumer Apps', 'Creator']),
      estMonthlyRev: z.string().trim().min(1).max(30),
      topHook: z.string().trim().min(3).max(200),
      topViews: z.string().trim().min(1).max(30),
      notes: z.string().trim().max(300).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid competitor details.' });
      return;
    }
    let cleanUrl: string | null = null;
    if (parsed.data.url) {
      cleanUrl = sanitizeHttpUrl(parsed.data.url);
      if (!cleanUrl) {
        res.status(400).json({ error: 'Competitor URL must be a valid public http(s) URL.' });
        return;
      }
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO competitors (id, user_id, name, handle, url, category, est_monthly_rev, top_hook, top_views, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.authUser!.id,
      parsed.data.name,
      parsed.data.handle,
      cleanUrl,
      parsed.data.category,
      parsed.data.estMonthlyRev,
      parsed.data.topHook,
      parsed.data.topViews,
      parsed.data.notes,
      now
    );
    const created = db.prepare(`SELECT * FROM competitors WHERE id = ?`).get(id);
    res.status(201).json({ competitor: created });
  });

  app.delete('/api/competitors/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    db.prepare(`DELETE FROM competitors WHERE id = ? AND user_id = ?`).run(
      req.params.id,
      req.authUser!.id
    );
    res.json({ ok: true });
  });

  // ===== AI Creators & Scheduled Queue =====
  app.get('/api/creators', requireAuth, (req: AuthedRequest, res: Response) => {
    const creators = db
      .prepare(`SELECT * FROM creators WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.authUser!.id);
    const posts = db
      .prepare(`SELECT * FROM scheduled_posts WHERE user_id = ? ORDER BY scheduled_for ASC`)
      .all(req.authUser!.id);
    res.json({ creators, posts });
  });

  app.post('/api/creators', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(40),
      hairstyle: z.string().trim().min(2).max(40),
      hairColor: z.string().trim().min(2).max(40),
      eyeColor: z.string().trim().min(2).max(40),
      accessory: z.string().trim().min(2).max(40),
      tone: z.string().trim().min(2).max(60).default('Sharp & Direct'),
      scheduleFreq: z.string().trim().min(2).max(40).default('Daily · 18:00'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid AI creator parameters.' });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO creators (id, user_id, name, hairstyle, hair_color, eye_color, accessory, tone, schedule_freq, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.authUser!.id,
      parsed.data.name,
      parsed.data.hairstyle,
      parsed.data.hairColor,
      parsed.data.eyeColor,
      parsed.data.accessory,
      parsed.data.tone,
      parsed.data.scheduleFreq,
      now
    );
    const created = db.prepare(`SELECT * FROM creators WHERE id = ?`).get(id);
    res.status(201).json({ creator: created });
  });

  app.post('/api/posts', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      creatorId: z.string().max(64).nullable().optional(),
      scriptId: z.string().max(64).nullable().optional(),
      platform: z.enum(['TikTok', 'Instagram Reels', 'YouTube Shorts', 'TikTok + Reels']),
      title: z.string().trim().min(2).max(100),
      scheduledFor: z.string().trim().min(4).max(32),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid post schedule fields.' });
      return;
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO scheduled_posts (id, user_id, creator_id, script_id, platform, title, scheduled_for, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending Approval', ?)`
    ).run(
      id,
      req.authUser!.id,
      parsed.data.creatorId ?? null,
      parsed.data.scriptId ?? null,
      parsed.data.platform,
      parsed.data.title,
      parsed.data.scheduledFor,
      now
    );
    const created = db.prepare(`SELECT * FROM scheduled_posts WHERE id = ?`).get(id);
    res.status(201).json({ post: created });
  });

  app.patch('/api/posts/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({ status: z.enum(['Pending Approval', 'Approved', 'Posted']) })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid post status.' });
      return;
    }
    db.prepare(`UPDATE scheduled_posts SET status = ? WHERE id = ? AND user_id = ?`).run(
      parsed.data.status,
      req.params.id,
      req.authUser!.id
    );
    const updated = db.prepare(`SELECT * FROM scheduled_posts WHERE id = ?`).get(req.params.id);
    res.json({ post: updated });
  });

  app.delete('/api/posts/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    db.prepare(`DELETE FROM scheduled_posts WHERE id = ? AND user_id = ?`).run(
      req.params.id,
      req.authUser!.id
    );
    res.json({ ok: true });
  });

  // ===== Media & FFmpeg Studio =====
  app.get('/api/media', requireAuth, (req: AuthedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT id, original_name, mime_type, bytes, kind, script_id, created_at FROM media_assets WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.authUser!.id);
    res.json({ assets: rows });
  });

  app.get('/api/media/:id/stream', requireAuth, (req: AuthedRequest, res: Response) => {
    const asset = db
      .prepare(`SELECT * FROM media_assets WHERE id = ? AND user_id = ?`)
      .get(req.params.id, req.authUser!.id) as
      | { filename: string; mime_type: string; original_name: string }
      | undefined;
    if (!asset) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const filePath = safeResolveInside(UPLOADS_DIR, req.authUser!.id, asset.filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Media file missing on disk.' });
      return;
    }
    res.setHeader('Content-Type', asset.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${asset.original_name.replace(/"/g, '')}"`);
    res.sendFile(filePath);
  });

  app.post('/api/media/:id/render', uploadLimiter, requireAuth, requireCsrf, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      verticalCrop: z.boolean().default(true),
      trimStartSec: z.number().min(0).max(600).default(0),
      maxDurationSec: z.number().min(2).max(120).default(25),
      captionText: z.string().trim().max(64).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid FFmpeg render settings.' });
      return;
    }
    const user = req.authUser!;
    const asset = db
      .prepare(`SELECT * FROM media_assets WHERE id = ? AND user_id = ?`)
      .get(req.params.id, user.id) as { filename: string; original_name: string } | undefined;
    if (!asset) {
      res.status(404).json({ error: 'Source media not found.' });
      return;
    }
    const userDir = safeResolveInside(UPLOADS_DIR, user.id);
    const inputPath = safeResolveInside(userDir, asset.filename);
    if (!fs.existsSync(inputPath)) {
      res.status(404).json({ error: 'Source file missing.' });
      return;
    }
    const outName = `edited-${crypto.randomUUID()}.mp4`;
    try {
      const outPath = await renderVideoWithFfmpeg({
        inputPath,
        outputDir: userDir,
        outputFilename: outName,
        verticalCrop: parsed.data.verticalCrop,
        trimStartSec: parsed.data.trimStartSec,
        maxDurationSec: parsed.data.maxDurationSec,
        captionText: parsed.data.captionText,
      });
      const stat = fs.statSync(outPath);
      const outId = crypto.randomUUID();
      const now = new Date().toISOString();
      const outOrig = `edited_${asset.original_name.replace(/\.[^.]+$/, '')}.mp4`;
      db.prepare(
        `INSERT INTO media_assets (id, user_id, filename, original_name, mime_type, bytes, kind, script_id, created_at)
         VALUES (?, ?, ?, ?, 'video/mp4', ?, 'rendered', NULL, ?)`
      ).run(outId, user.id, outName, outOrig, stat.size, now);

      logAudit(user.id, 'FFMPEG_RENDERED', `${outOrig} (${stat.size} bytes)`, getClientIp(req), 'info');
      res.status(201).json({
        asset: {
          id: outId,
          original_name: outOrig,
          mime_type: 'video/mp4',
          bytes: stat.size,
          kind: 'rendered',
          created_at: now,
        },
      });
    } catch {
      logAudit(user.id, 'FFMPEG_FAILED', `Failed rendering ${asset.original_name}`, getClientIp(req), 'warn');
      res.status(500).json({ error: 'Video rendering failed. Ensure your clip has valid video frames.' });
    }
  });

  app.delete('/api/media/:id', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const asset = db
      .prepare(`SELECT filename FROM media_assets WHERE id = ? AND user_id = ?`)
      .get(req.params.id, req.authUser!.id) as { filename: string } | undefined;
    if (asset) {
      const p = safeResolveInside(UPLOADS_DIR, req.authUser!.id, asset.filename);
      if (fs.existsSync(p)) fs.unlinkSync(p);
      db.prepare(`DELETE FROM media_assets WHERE id = ? AND user_id = ?`).run(
        req.params.id,
        req.authUser!.id
      );
    }
    res.json({ ok: true });
  });

  // ===== Encrypted BYOK API Key Vault (AES-256-GCM) =====
  app.get('/api/vault', requireAuth, (req: AuthedRequest, res: Response) => {
    const keys = db
      .prepare(`SELECT provider, key_hint, updated_at FROM vault_keys WHERE user_id = ?`)
      .all(req.authUser!.id);
    res.json({ keys });
  });

  app.post('/api/vault', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      provider: z.enum(['openai', 'gemini']),
      apiKey: z.string().trim().min(12).max(200),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid API key (12+ chars).' });
      return;
    }
    const encrypted = encryptSecret(parsed.data.apiKey);
    const hint = maskSecret(parsed.data.apiKey);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO vault_keys (id, user_id, provider, encrypted_key, key_hint, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, provider) DO UPDATE SET
         encrypted_key = excluded.encrypted_key,
         key_hint = excluded.key_hint,
         updated_at = excluded.updated_at`
    ).run(crypto.randomUUID(), req.authUser!.id, parsed.data.provider, encrypted, hint, now);

    logAudit(
      req.authUser!.id,
      'VAULT_KEY_STORED',
      `Encrypted ${parsed.data.provider} key (${hint}) with AES-256-GCM`,
      getClientIp(req),
      'info'
    );
    res.json({ provider: parsed.data.provider, key_hint: hint, updated_at: now });
  });

  app.delete('/api/vault/:provider', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    db.prepare(`DELETE FROM vault_keys WHERE user_id = ? AND provider = ?`).run(
      req.authUser!.id,
      req.params.provider
    );
    logAudit(req.authUser!.id, 'VAULT_KEY_REMOVED', `Removed ${req.params.provider} key`, getClientIp(req), 'info');
    res.json({ ok: true });
  });

  // ===== Security Overview, Session Revocation & Data Export =====
  app.get('/api/security/overview', requireAuth, (req: AuthedRequest, res: Response) => {
    const sessions = db
      .prepare(
        `SELECT token_hash, user_agent, ip, created_at, last_seen_at, expires_at
         FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC`
      )
      .all(req.authUser!.id) as {
      token_hash: string;
      user_agent: string;
      ip: string;
      created_at: string;
      last_seen_at: string;
      expires_at: number;
    }[];

    const sanitizedSessions = sessions.map((s) => ({
      idPrefix: s.token_hash.slice(0, 10),
      isCurrent: s.token_hash === req.sessionHash,
      userAgent: s.user_agent,
      ip: s.ip,
      createdAt: s.created_at,
      lastSeenAt: s.last_seen_at,
      expiresAt: new Date(s.expires_at).toISOString(),
    }));

    const auditLogs = db
      .prepare(
        `SELECT id, event, detail, ip, severity, created_at FROM audit_logs
         WHERE user_id = ? ORDER BY created_at DESC LIMIT 40`
      )
      .all(req.authUser!.id);

    res.json({ sessions: sanitizedSessions, auditLogs });
  });

  app.post('/api/security/revoke-others', requireAuth, requireCsrf, (req: AuthedRequest, res: Response) => {
    db.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash != ?`).run(
      req.authUser!.id,
      req.sessionHash ?? ''
    );
    logAudit(req.authUser!.id, 'SESSIONS_REVOKED', 'Revoked all other active sessions', getClientIp(req), 'warn');
    res.json({ ok: true });
  });

  app.get('/api/security/export', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authUser!.id;
    const payload = {
      exportedAt: new Date().toISOString(),
      user: req.authUser,
      scripts: db.prepare(`SELECT * FROM scripts WHERE user_id = ?`).all(uid),
      competitors: db.prepare(`SELECT * FROM competitors WHERE user_id = ?`).all(uid),
      creators: db.prepare(`SELECT * FROM creators WHERE user_id = ?`).all(uid),
      scheduledPosts: db.prepare(`SELECT * FROM scheduled_posts WHERE user_id = ?`).all(uid),
      vaultProviders: db.prepare(`SELECT provider, key_hint, updated_at FROM vault_keys WHERE user_id = ?`).all(uid),
    };
    logAudit(uid, 'DATA_EXPORTED', 'Workspace JSON exported', getClientIp(req), 'info');
    res.setHeader('Content-Disposition', 'attachment; filename="klipra-workspace-export.json"');
    res.json(payload);
  });

  // ===== Static Frontend + SPA Fallback =====
  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { index: false }));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  return app;
}
