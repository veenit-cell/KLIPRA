import crypto from 'node:crypto';
import { db } from './db.ts';
import { decryptSecret } from './security.ts';

interface GeneratedScript {
  title: string;
  niche: string;
  hook: string;
  body: string;
  cta: string;
  format: string;
  durationSec: number;
  engine: 'klipra-pattern-engine' | 'openai-byok' | 'gemini-byok';
}

const FORMAT_PLAYBOOKS = [
  {
    format: 'Cost Breakdown',
    hookTpl: (topic: string) =>
      `You’re overpaying every week on ${topic} when this 15-second method works better.`,
    bodyTpl: (topic: string) =>
      `0:00 Hold up the everyday expensive option for ${topic}\n0:04 Snap transition to your streamlined workflow\n0:11 Show side-by-side time & cost tally\n0:17 Real customer result close-up`,
    cta: 'Save this and tap the link in bio to try it yourself.',
    durationSec: 22,
  },
  {
    format: 'Myth Buster',
    hookTpl: (topic: string) =>
      `Nobody in ${topic} wants to admit why the usual advice fails after day 3.`,
    bodyTpl: (topic: string) =>
      `0:00 Bold 5-word text hook over studio close-up\n0:04 Cross out the common mistake\n0:10 Reveal the 2-step mechanism behind ${topic}\n0:19 Proof frame with clear numbers`,
    cta: 'Comment GUIDE and I’ll send you the exact checklist.',
    durationSec: 24,
  },
  {
    format: 'Founder POV',
    hookTpl: (topic: string) =>
      `3 things I wish I knew before building around ${topic}.`,
    bodyTpl: (topic: string) =>
      `0:00 Eye-level direct intro with tight punch-in\n0:05 Lesson #1: What actually moved retention\n0:13 Lesson #2: Why pace beats production budget\n0:21 Lesson #3: The repeatable weekly loop`,
    cta: 'Follow for part 2 or grab the starter kit in bio.',
    durationSec: 28,
  },
];

export async function generateViralScript(
  userId: string,
  topic: string,
  niche: string,
  preferredFormat?: string
): Promise<GeneratedScript> {
  const cleanTopic = topic.trim().slice(0, 140) || 'your flagship offer';
  const cleanNiche = niche.trim().slice(0, 60) || 'General';

  // Check if user has an encrypted BYOK key stored in vault
  const openaiRow = db
    .prepare(`SELECT encrypted_key FROM vault_keys WHERE user_id = ? AND provider = 'openai'`)
    .get(userId) as { encrypted_key: string } | undefined;

  if (openaiRow) {
    try {
      const apiKey = decryptSecret(openaiRow.encrypted_key);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'Return strict JSON with keys: title, hook, body, cta, format, durationSec (integer 15-45). Write a punchy short-form viral video script (TikTok/Reels/Shorts) with timestamps in body.',
            },
            {
              role: 'user',
              content: `Topic: ${cleanTopic}\nNiche: ${cleanNiche}\nFormat: ${preferredFormat || 'High-retention hook'}`,
            },
          ],
        }),
      });
      clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const content = json.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content) as Partial<GeneratedScript>;
          if (parsed.hook && parsed.body && parsed.cta) {
            return {
              title: String(parsed.title || `${cleanTopic} — Viral Cut`).slice(0, 90),
              niche: cleanNiche,
              hook: String(parsed.hook).slice(0, 300),
              body: String(parsed.body).slice(0, 1500),
              cta: String(parsed.cta).slice(0, 240),
              format: String(parsed.format || preferredFormat || 'AI Remix').slice(0, 40),
              durationSec: Math.min(60, Math.max(12, Number(parsed.durationSec) || 24)),
              engine: 'openai-byok',
            };
          }
        }
      }
    } catch {
      // Fall back gracefully without exposing secrets
    }
  }

  const geminiRow = db
    .prepare(`SELECT encrypted_key FROM vault_keys WHERE user_id = ? AND provider = 'gemini'`)
    .get(userId) as { encrypted_key: string } | undefined;

  if (geminiRow) {
    try {
      const apiKey = decryptSecret(geminiRow.encrypted_key);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const resp = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Return ONLY valid JSON with keys: title, hook, body, cta, format, durationSec (integer 15-45). Write a viral short-form video script with timestamps in body.\nTopic: ${cleanTopic}\nNiche: ${cleanNiche}\nFormat: ${preferredFormat || 'High-retention hook'}`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      clearTimeout(timer);
      if (resp.ok) {
        const json = (await resp.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as Partial<GeneratedScript>;
          if (parsed.hook && parsed.body && parsed.cta) {
            return {
              title: String(parsed.title || `${cleanTopic} — Viral Cut`).slice(0, 90),
              niche: cleanNiche,
              hook: String(parsed.hook).slice(0, 300),
              body: String(parsed.body).slice(0, 1500),
              cta: String(parsed.cta).slice(0, 240),
              format: String(parsed.format || preferredFormat || 'Gemini Remix').slice(0, 40),
              durationSec: Math.min(60, Math.max(12, Number(parsed.durationSec) || 24)),
              engine: 'gemini-byok',
            };
          }
        }
      }
    } catch {
      // Fall back gracefully to local deterministic Viral Pattern Engine without exposing secrets
    }
  }

  const playbook =
    FORMAT_PLAYBOOKS.find(
      (p) => preferredFormat && p.format.toLowerCase() === preferredFormat.toLowerCase()
    ) ?? FORMAT_PLAYBOOKS[cleanTopic.length % FORMAT_PLAYBOOKS.length];

  return {
    title: `${cleanTopic.slice(0, 48)} · ${playbook.format}`,
    niche: cleanNiche,
    hook: playbook.hookTpl(cleanTopic),
    body: playbook.bodyTpl(cleanTopic),
    cta: playbook.cta,
    format: playbook.format,
    durationSec: playbook.durationSec,
    engine: 'klipra-pattern-engine',
  };
}

export async function runCopilotCommand(
  userId: string,
  userMessage: string
): Promise<{
  reply: string;
  action?: { type: string; data: unknown };
}> {
  const lower = userMessage.toLowerCase();

  // 1. Credits / status check
  if (lower.includes('credit') || lower.includes('quota') || lower.includes('plan')) {
    const user = db
      .prepare(`SELECT plan, credits FROM users WHERE id = ?`)
      .get(userId) as { plan: string; credits: number };
    const scriptsCount = (
      db.prepare(`SELECT COUNT(*) AS c FROM scripts WHERE user_id = ?`).get(userId) as { c: number }
    ).c;
    return {
      reply: `You are on the **${user.plan}** plan with **${user.credits.toLocaleString('en-US')} credits** remaining (≈ ${Math.floor(user.credits / 7)} full scripted videos or ${Math.floor(user.credits / 30)} AI B-roll clips). You currently have ${scriptsCount} saved script(s) in your studio.`,
    };
  }

  // 2. Find viral hooks in library
  if (lower.includes('find') || lower.includes('search') || lower.includes('hook') || lower.includes('trend')) {
    const words = lower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !['find', 'hooks', 'hook', 'viral', 'show', 'search', 'about', 'that', 'this', 'with', 'videos', 'video', 'make', 'business'].includes(w));

    const all = db
      .prepare(`SELECT id, title, niche, format, views, retention_pct, hook_text FROM viral_templates ORDER BY retention_pct DESC`)
      .all() as {
      id: string;
      title: string;
      niche: string;
      format: string;
      views: string;
      retention_pct: number;
      hook_text: string;
    }[];

    const matched = words.length
      ? all.filter((t) =>
          words.some(
            (w) =>
              t.niche.toLowerCase().includes(w) ||
              t.title.toLowerCase().includes(w) ||
              t.hook_text.toLowerCase().includes(w) ||
              t.format.toLowerCase().includes(w)
          )
        )
      : all;

    const top = (matched.length ? matched : all).slice(0, 3);
    return {
      reply: `Found ${top.length} high-retention format(s) ready to remake:\n${top
        .map((t, i) => `${i + 1}. **${t.title}** (${t.views} views · ${t.retention_pct}% hold) — ${t.hook_text}`)
        .join('\n')}\n\nSay "write a script for [your product]" and I’ll save a custom cut straight to your Script Studio.`,
      action: { type: 'templates', data: top },
    };
  }

  // 3. Write & save a real script into SQLite
  if (lower.includes('write') || lower.includes('script') || lower.includes('create') || lower.includes('remake')) {
    const cleaned = userMessage
      .replace(/^(please\s+)?(write|create|make|generate|draft|remake)\s+(a\s+)?(viral\s+)?(video\s+)?(script\s+)?(for|about|on)?\s*/i, '')
      .trim();
    const topic = cleaned || 'my brand launch';
    const generated = await generateViralScript(userId, topic, 'Custom');
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO scripts (id, user_id, title, niche, hook, body, cta, format, duration_sec, status, source_template_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Ready to Film', NULL, ?, ?)`
    ).run(
      id,
      userId,
      generated.title,
      generated.niche,
      generated.hook,
      generated.body,
      generated.cta,
      generated.format,
      generated.durationSec,
      now,
      now
    );

    // Deduct 7 credits safely (prevent negative)
    db.prepare(`UPDATE users SET credits = MAX(0, credits - 7) WHERE id = ?`).run(userId);

    return {
      reply: `Done! Saved **"${generated.title}"** (${generated.durationSec}s · ${generated.format}) to your Script Studio using \`${generated.engine}\` (−7 credits).\n\n**Hook:** ${generated.hook}\n**CTA:** ${generated.cta}`,
      action: { type: 'script_created', data: { id, ...generated } },
    };
  }

  // 4. Competitor spy lookup
  if (lower.includes('competitor') || lower.includes('spy')) {
    const comps = db
      .prepare(`SELECT name, handle, est_monthly_rev, top_views, top_hook FROM competitors WHERE user_id = ? LIMIT 4`)
      .all(userId) as {
      name: string;
      handle: string;
      est_monthly_rev: string;
      top_views: string;
      top_hook: string;
    }[];
    if (comps.length === 0) {
      return { reply: 'You haven’t added any competitors yet. Open the **Competitor Spy** tab to track a brand!' };
    }
    return {
      reply: `Here’s what your tracked competitors are pulling:\n${comps
        .map((c) => `• **${c.name}** (${c.handle}) — ${c.est_monthly_rev} est. · Top video ${c.top_views}: ${c.top_hook}`)
        .join('\n')}`,
      action: { type: 'competitors', data: comps },
    };
  }

  return {
    reply: `I can run live actions in your workspace! Try asking:\n• "Find viral hooks for skincare"\n• "Write a script for our new cold brew bottle"\n• "Spy on my competitors"\n• "How many credits do I have?"`,
  };
}
