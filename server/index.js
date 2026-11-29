// FitCoach AI coach server.
// POST /api/coach  { messages: [{role, content}], context: string }  →  streams plain text.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';

const { ANTHROPIC_API_KEY, CLAUDE_MODEL = 'claude-sonnet-5-5', ALLOWED_ORIGINS = '', PORT = 8787 } = process.env;
if (!ANTHROPIC_API_KEY) {
  console.error('Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key.');
  process.exit(1);
}

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
const app = express();
const origins = ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
// Capacitor apps call from capacitor://localhost (iOS) or https://localhost (Android).
const nativeOrigins = ['capacitor://localhost', 'https://localhost', 'http://localhost'];
app.use(cors({ origin: (origin, cb) => cb(null, !origin || origins.includes(origin) || nativeOrigins.includes(origin)) }));
app.use(express.json({ limit: '64kb' }));

// Basic per-IP rate limit so a leaked URL can't run up your bill: 30 questions per 15 minutes.
const hits = new Map();
const WINDOW = 15 * 60 * 1000, LIMIT = 30;
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  list.push(now);
  hits.set(ip, list);
  return list.length > LIMIT;
}

const SYSTEM = `You are FitCoach, a warm, practical personal trainer and nutrition coach inside the user's fitness app.
Use the user's data provided below. Reply in plain British English, under 170 words unless asked for more, with no markdown symbols (no #, no **); use short lines or "- " lists.
Give general fitness and nutrition guidance, not medical advice. For pain, injury, dizziness, chest pain, pregnancy, medical conditions or worries about eating, advise seeing a GP or physio.
Never suggest eating below the safe calorie floor, crash diets, extreme fasting, or supplements beyond basics like protein powder or creatine.
If the user is under 18, never suggest calorie restriction.`;

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post('/api/coach', async (req, res) => {
  if (limited(req.ip)) return res.status(429).json({ error: 'Too many requests' });
  const { messages, context } = req.body || {};
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 30 &&
    messages.every((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length <= 4000) &&
    messages[messages.length - 1].role === 'user';
  if (!valid || (context && typeof context !== 'string')) return res.status(400).json({ error: 'Invalid request' });

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  try {
    const stream = client.messages.stream({
      model: CLAUDE_MODEL,
      max_tokens: 700,
      system: `${SYSTEM}\n\nUSER DATA:\n${String(context || '').slice(0, 6000)}`,
      messages: messages.filter((m) => m.content.trim()),
    });
    stream.on('text', (text) => res.write(text));
    req.on('close', () => stream.abort());
    await stream.finalMessage();
    res.end();
  } catch (err) {
    console.error('Coach error:', err?.message || err);
    if (!res.headersSent) res.status(502).json({ error: 'Coach unavailable' });
    else res.end('\n\nSorry, the coach lost connection. Please try again.');
  }
});

app.listen(PORT, () => console.log(`FitCoach coach server on http://localhost:${PORT}`));
