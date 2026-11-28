/**
 * POST /api/assistant { question, history? } → { answer }
 * GET  /api/assistant                        → { ready } (wakes a sleeping Space)
 *
 * Forwards recruiter questions to the fine-tuned model on a Hugging Face Space (llama.cpp), with
 * the site's fact sheet as the system prompt, the API key the Space expects, input limits and a
 * per-IP rate limit. Any failure answers 503/502 and the console falls back to its scripted answers.
 *
 * Env: ASSISTANT_URL (the Space, e.g. https://<user>-rp-01.hf.space), ASSISTANT_API_KEY.
 */

interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

const MAX_QUESTION = 200;
const MAX_TURNS = 4;
const UPSTREAM_TIMEOUT = 25_000;
/** Per IP, per function instance (best effort: instances come and go). */
const RATE = { max: 20, windowMs: 10 * 60_000 };

const hits = new Map<string, number[]>();
let system: string | null = null;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE.max;
}

/** The same system prompt the model was trained with, read from the deployed site. */
async function systemPrompt(req: Request) {
  if (system) return system;
  const res = await fetch(new URL('/assistant/facts.json', req.url));
  if (!res.ok) throw new Error(`facts.json: ${res.status}`);
  system = ((await res.json()) as { system: string }).system;
  return system;
}

export default async (req: Request, context: { ip?: string }) => {
  const base = process.env.ASSISTANT_URL?.replace(/\/$/, '');
  const key = process.env.ASSISTANT_API_KEY;
  if (!base) return json({ error: 'not configured' }, 503);

  // Only this site's own pages may call it.
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return json({ error: 'forbidden' }, 403);

  if (req.method === 'GET') {
    const ready = await fetch(`${base}/health`, { signal: AbortSignal.timeout(5_000) })
      .then((res) => res.ok)
      .catch(() => false);
    return json({ ready });
  }
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  if (limited(context.ip ?? 'unknown')) return json({ error: 'too many questions' }, 429);

  let question = '';
  let history: Turn[] = [];
  try {
    const body = (await req.json()) as { question?: unknown; history?: unknown };
    question = typeof body.question === 'string' ? body.question.trim().slice(0, MAX_QUESTION) : '';
    history = (Array.isArray(body.history) ? body.history : [])
      .filter((t): t is Turn => (t?.role === 'user' || t?.role === 'assistant') && typeof t?.content === 'string')
      .slice(-MAX_TURNS * 2)
      .map((t) => ({ role: t.role, content: t.content.slice(0, 600) }));
  } catch {
    return json({ error: 'bad request' }, 400);
  }
  if (!question) return json({ error: 'empty question' }, 400);

  try {
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        messages: [{ role: 'system', content: await systemPrompt(req) }, ...history, { role: 'user', content: question }],
        temperature: 0.2,
        max_tokens: 220,
        // The fact sheet is the same every time: let llama.cpp reuse it.
        cache_prompt: true,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT),
    });
    if (!res.ok) return json({ error: `upstream ${res.status}` }, 502);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = data.choices?.[0]?.message?.content?.trim();
    return answer ? json({ answer }) : json({ error: 'empty answer' }, 502);
  } catch {
    return json({ error: 'upstream unavailable' }, 503);
  }
};

export const config = { path: '/api/assistant' };
