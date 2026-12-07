import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const app = express();
app.use(express.json({ limit: '64kb' }));

export function createLimiter(limit, windowMs) {
  const windows = new Map();
  return (address, now = Date.now()) => {
    const previous = windows.get(address);
    if (!previous || now >= previous.resetAt) {
      if (windows.size >= 4096) {
        for (const [key, entry] of windows) {
          if (now >= entry.resetAt) windows.delete(key);
        }
      }
      if (windows.size >= 4096 && !windows.has(address)) return false;
      windows.set(address, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (previous.count >= limit) return false;
    previous.count += 1;
    return true;
  };
}

const allowChat = createLimiter(20, 60_000);

app.post('/api/chat', async (req, res) => {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json.' });
  }
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return res.status(503).json({ error: 'Chat server is not configured.' });

  const { system, messages } = req.body ?? {};
  if (typeof system !== 'string' || system.length > 8000 ||
      !Array.isArray(messages) || messages.length === 0 || messages.length > 30 ||
      messages.at(-1)?.role !== 'user' ||
      !messages.every(message => message &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string' &&
        message.content.trim().length > 0 && message.content.length <= 8000)) {
    return res.status(400).json({ error: 'Invalid chat history.' });
  }
  if (!allowChat(req.ip)) return res.status(429).json({ error: 'Too many chat requests. Try again shortly.' });

  try {
    const response = await app.locals.providerFetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: AbortSignal.timeout(30_000),
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-4-6',
        max_tokens: 1000,
        system,
        messages: messages.map(({ role, content }) => ({ role, content })),
      }),
    });
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      if (retryAfter) res.set('Retry-After', retryAfter);
      return res.status(429).json({ error: 'Chat provider is busy. Try again later.' });
    }
    if (!response.ok) return res.status(502).json({ error: 'Chat provider rejected the request.' });
    const payload = await response.json();
    const reply = Array.isArray(payload?.content)
      ? payload.content.filter(part => part?.type === 'text' && typeof part.text === 'string')
        .map(part => part.text).join('\n').trim()
      : '';
    if (!reply) return res.status(502).json({ error: 'Chat provider returned no text.' });
    return res.json({ content: [{ type: 'text', text: reply }] });
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      return res.status(504).json({ error: 'Chat provider timed out.' });
    }
    return res.status(502).json({ error: 'Chat provider is unavailable.' });
  }
});

app.locals.providerFetch = (...args) => fetch(...args);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));

const root = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(root, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));

app.use((error, _req, res, next) => {
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Chat request is too large.' });
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  next(error);
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  app.listen(Number(process.env.PORT) || 3001, () => console.log('Chat server listening'));
}
