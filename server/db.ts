import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'klipra.db');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'Pro',
    credits INTEGER NOT NULL DEFAULT 2500,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    csrf_token TEXT NOT NULL,
    user_agent TEXT NOT NULL,
    ip TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS viral_templates (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    niche TEXT NOT NULL,
    format TEXT NOT NULL,
    views TEXT NOT NULL,
    retention_pct INTEGER NOT NULL,
    duration_sec INTEGER NOT NULL,
    hook_text TEXT NOT NULL,
    body_outline TEXT NOT NULL,
    cta_text TEXT NOT NULL,
    pace_bpm INTEGER NOT NULL,
    theme TEXT NOT NULL,
    is_custom INTEGER NOT NULL DEFAULT 0,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scripts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    niche TEXT NOT NULL,
    hook TEXT NOT NULL,
    body TEXT NOT NULL,
    cta TEXT NOT NULL,
    format TEXT NOT NULL,
    duration_sec INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Draft',
    source_template_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS competitors (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    handle TEXT NOT NULL,
    url TEXT,
    category TEXT NOT NULL,
    est_monthly_rev TEXT NOT NULL,
    top_hook TEXT NOT NULL,
    top_views TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS creators (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hairstyle TEXT NOT NULL,
    hair_color TEXT NOT NULL,
    eye_color TEXT NOT NULL,
    accessory TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT 'Energetic & Direct',
    schedule_freq TEXT NOT NULL DEFAULT 'Daily · 18:00',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scheduled_posts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    creator_id TEXT REFERENCES creators(id) ON DELETE SET NULL,
    script_id TEXT REFERENCES scripts(id) ON DELETE SET NULL,
    platform TEXT NOT NULL,
    title TEXT NOT NULL,
    scheduled_for TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending Approval',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    bytes INTEGER NOT NULL,
    kind TEXT NOT NULL,
    script_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vault_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    encrypted_key TEXT NOT NULL,
    key_hint TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, provider)
  );

  CREATE TABLE IF NOT EXISTS chat_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conversation_id TEXT,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    meta_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS content_strategy (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    workspace_name TEXT NOT NULL,
    product_name TEXT NOT NULL DEFAULT '',
    product_desc TEXT NOT NULL DEFAULT '',
    target_audience TEXT NOT NULL DEFAULT '',
    niche TEXT NOT NULL DEFAULT 'Food & Cafe',
    cadence TEXT NOT NULL DEFAULT '5 videos / week',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS trial_reels (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    variants_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    event TEXT NOT NULL,
    detail TEXT NOT NULL,
    ip TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'info',
    created_at TEXT NOT NULL
  );
`);

export function logAudit(
  userId: string | null,
  event: string,
  detail: string,
  ip: string,
  severity: 'info' | 'warn' | 'critical' = 'info'
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, user_id, event, detail, ip, severity, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(crypto.randomUUID(), userId, event, detail, ip, severity, new Date().toISOString());
}

// Seed curated Viral Library templates once if empty
const existingCount = db
  .prepare(`SELECT COUNT(*) AS cnt FROM viral_templates WHERE is_custom = 0`)
  .get() as { cnt: number };

if (existingCount.cnt === 0) {
  const now = new Date().toISOString();
  const seeds = [
    ['tpl-1', 'Molten Reveal Macro Pull', 'Food & Cafe', 'Sensory Loop', '67.6M', 76, 22, '“Wait until you hear the crunch at second 0:03…”', '0:00 Macro spoon pull with silence break\n0:04 Overhead ingredient pour\n0:14 Close-up texture bite\n0:19 Location / drop reminder', 'Link in bio before Friday batch sells out.', 124, 'bakery'],
    ['tpl-2', '$7/Day Cafe Ratio Breakdown', 'Food & Cafe', 'Cost Breakdown', '41.3M', 73, 19, '“You’re burning $7 every morning when this takes 12 seconds.”', '0:00 Pour iced milk over espresso swirl\n0:05 Show exact 2:1 ratio on screen\n0:12 Cost comparison pill ($0.68 vs $7.20)\n0:16 Pour finish + taste', 'Grab our starter roast bag in bio.', 118, 'coffee'],
    ['tpl-3', '2-Step Barrier Routine Myth', 'Skincare', 'Myth Buster', '18.4M', 71, 26, '“Dermatologists quietly stopped recommending 6-step routines.”', '0:00 Frosted bottle in golden window light\n0:05 Cross out 4 unnecessary bottles\n0:12 Single dropper application macro\n0:20 14-day hydration readout', 'Try our 2-step starter kit risk-free.', 112, 'skincare'],
    ['tpl-4', 'Stack Collapse SaaS Demo', 'SaaS', 'Tool Stack', '22.1M', 69, 28, '“I cancelled 4 pricey tools and replaced them in 90 seconds.”', '0:00 Show 4 monthly invoice totals\n0:06 Screen punch-in to single dashboard\n0:16 Live automation trigger running\n0:23 Time + dollars saved tally', 'Comment STACK for the free template.', 128, 'saas'],
    ['tpl-5', 'Founder Standup POV Skit', 'SaaS', 'POV Skit', '11.0M', 74, 24, '“I let an AI handle our Monday standup so I could finish shipping.”', '0:00 Laptop desk shot with cobalt rim light\n0:05 Split view of live notes summarizing\n0:15 Team Slack ping reactions\n0:20 Punchline + product reveal', 'Try it free on your next call.', 120, 'desk'],
    ['tpl-6', '400 Launch Orders ASMR Pack', 'E-commerce', 'ASMR Dispatch', '19.4M', 66, 21, '“Packing 400 launch orders from my living room before 6pm.”', '0:00 Crisp tape rip & kraft box snap\n0:05 Tissue fold + handwritten card\n0:12 Speed-ramped stack of boxes\n0:18 Thank-you close', 'Restock live now — tap shop.', 132, 'unboxing'],
    ['tpl-7', 'Sub-25 5K Pacing Tweak', 'Fitness', 'Biomechanics Tip', '15.8M', 68, 25, '“Why runners are dropping 2 minutes off their 5K with this tweak.”', '0:00 Sunrise bridge shoe lace-up\n0:05 Slow-mo cadence comparison\n0:14 Breathing & stride cue overlay\n0:21 Finish split screenshot', 'Save this for tomorrow’s run.', 136, 'fitness'],
    ['tpl-8', '$90 vs $260 Blind Drop Test', 'Fitness', 'Side-by-Side', '14.5M', 70, 34, '“Blind test: $90 daily trainer vs $260 carbon racer.”', '0:00 Both shoes masked on concrete\n0:08 First mile split check\n0:19 Energy return & cushion score\n0:29 Price reveal shock', 'Which one would you pick? Vote below.', 126, 'wellness'],
    ['tpl-9', '3 Things Before Opening My Shop', 'E-commerce', 'Founder Story', '13.7M', 64, 30, '“3 things I wish I knew before opening my online shop.”', '0:00 Direct-to-camera hook in studio\n0:06 Lesson 1: Hero SKU focus\n0:14 Lesson 2: Repeat retention trigger\n0:22 Lesson 3: Daily short-form loop', 'Link in bio if you want to try our hero drop.', 110, 'studio'],
    ['tpl-10', 'Iced Pistachio Matcha Ratio', 'Food & Cafe', 'Recipe Hook', '8.4M', 67, 20, '“Cafe baristas guard this exact iced matcha ratio — here it is.”', '0:00 Whisk foam close-up\n0:06 Pour over ribbed ice glass\n0:13 Exact gram measurements\n0:17 First sip reaction', 'Save this ratio & tag a matcha friend.', 116, 'matcha'],
  ];

  const insert = db.prepare(`
    INSERT INTO viral_templates
      (id, title, niche, format, views, retention_pct, duration_sec, hook_text, body_outline, cta_text, pace_bpm, theme, is_custom, user_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
  `);
  for (const row of seeds) {
    insert.run(...row, now);
  }
}

export function seedUserWorkspace(userId: string, name: string): void {
  const now = new Date().toISOString();
  const scriptId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO scripts (id, user_id, title, niche, hook, body, cta, format, duration_sec, status, source_template_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    scriptId,
    userId,
    'Launch Hero Hook — $7 vs $0.68 Ratio',
    'Food & Cafe',
    'You’re burning $7 every morning when this takes 12 seconds.',
    '0:00 Macro pour over crystal ice\n0:05 Show exact 2:1 ratio overlay\n0:12 Cost breakdown ($0.68 vs $7.20)\n0:16 Crisp reaction shot',
    'Tap link in bio to grab our launch roast.',
    'Cost Breakdown',
    22,
    'Ready to Film',
    'tpl-2',
    now,
    now
  );

  const creatorId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO creators (id, user_id, name, hairstyle, hair_color, eye_color, accessory, tone, schedule_freq, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    creatorId,
    userId,
    'Maya',
    'Long layers',
    'Cobalt tint',
    'Warm hazel',
    'None',
    'Sharp & Conversational',
    'Daily · 18:00',
    now
  );

  const compInsert = db.prepare(`
    INSERT INTO competitors (id, user_id, name, handle, url, category, est_monthly_rev, top_hook, top_views, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  compInsert.run(
    crypto.randomUUID(),
    userId,
    'RoastClub',
    '@roastclub.co',
    'https://example.com/roastclub',
    'E-commerce',
    '$175K/mo',
    '“You’re burning $7/day when this takes 12 seconds”',
    '170M views',
    'High retention on 1.3s cut cadence',
    now
  );
  compInsert.run(
    crypto.randomUUID(),
    userId,
    'CloudShelf',
    '@cloudshelf',
    'https://example.com/cloudshelf',
    'SaaS',
    '$1.14M/mo',
    '“How I hit my first $10k week without running ads”',
    '661M views',
    'Founder story + packing ASMR performs best',
    now
  );

  db.prepare(`
    INSERT INTO scheduled_posts (id, user_id, creator_id, script_id, platform, title, scheduled_for, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    userId,
    creatorId,
    scriptId,
    'TikTok + Reels',
    'Launch Hero Hook — $7 vs $0.68 Ratio',
    new Date(Date.now() + 86400_000).toISOString().slice(0, 16),
    'Pending Approval',
    now
  );

  const convId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO chat_conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
  ).run(convId, userId, 'Welcome & launch strategy', now, now);

  db.prepare(`
    INSERT INTO content_strategy (user_id, workspace_name, product_name, product_desc, target_audience, niche, cadence, updated_at)
    VALUES (?, ?, '', '', '', 'Food & Cafe', '5 videos / week', ?)
  `).run(userId, `${name.split(' ')[0]}'s Studio`, now);

  db.prepare(`
    INSERT INTO chat_messages (id, user_id, conversation_id, role, content, meta_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    userId,
    convId,
    'assistant',
    `Welcome to Klipilot, ${name}! Your personal workspace is live and encrypted. Ask me to "find hooks for skincare", "write a script about AI tools", or "show my credits".`,
    JSON.stringify({ kind: 'welcome' }),
    now
  );
}
