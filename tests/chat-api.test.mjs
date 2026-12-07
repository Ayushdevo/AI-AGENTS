import assert from 'node:assert/strict';
import { test } from 'node:test';
import { app, createLimiter } from '../server.mjs';

test('rate limit allows a fresh window but blocks bursts from one address', () => {
  const allowed = createLimiter(2, 60_000);
  assert.equal(allowed('person-a', 1000), true);
  assert.equal(allowed('person-a', 1001), true);
  assert.equal(allowed('person-a', 1002), false);
  assert.equal(allowed('person-b', 1002), true);
  assert.equal(allowed('person-a', 61_000), true);
});

test('chat proxy validates input and keeps provider credentials server-side', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/chat`;
  const previousKey = process.env.ANTHROPIC_API_KEY;
  const previousFetch = app.locals.providerFetch;
  const post = body => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  try {
    const unsupported = await fetch(url, { method: 'POST', body: 'hello' });
    assert.equal(unsupported.status, 415);
    delete process.env.ANTHROPIC_API_KEY;
    assert.equal((await post({ system: 'help', messages: [{ role: 'user', content: 'hello' }] })).status, 503);
    process.env.ANTHROPIC_API_KEY = 'test-secret-only-on-server';
    assert.equal((await post({ system: 'help', messages: [{ role: 'system', content: 'bad' }] })).status, 400);
    let upstream;
    app.locals.providerFetch = async (_url, options) => {
      upstream = options;
      return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'Hello!' }] }) };
    };
    const response = await post({ system: 'be useful', messages: [{ role: 'user', content: 'hello', injected: 'ignored' }] });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result, { content: [{ type: 'text', text: 'Hello!' }] });
    assert.ok(!JSON.stringify(result).includes('test-secret-only-on-server'));
    assert.equal(upstream.headers['x-api-key'], 'test-secret-only-on-server');
    assert.deepEqual(JSON.parse(upstream.body).messages, [{ role: 'user', content: 'hello' }]);
    app.locals.providerFetch = async () => new Response(null, { status: 429, headers: { 'Retry-After': '12' } });
    const busy = await post({ system: '', messages: [{ role: 'user', content: 'hello' }] });
    assert.equal(busy.status, 429);
    assert.equal(busy.headers.get('retry-after'), '12');
    app.locals.providerFetch = async () => { throw new DOMException('deadline', 'TimeoutError'); };
    assert.equal((await post({ system: '', messages: [{ role: 'user', content: 'hello' }] })).status, 504);
    app.locals.providerFetch = async () => ({ ok: false });
    const rejected = await post({ system: '', messages: [{ role: 'user', content: 'hello' }] });
    assert.equal(rejected.status, 502);
    assert.ok(!JSON.stringify(await rejected.json()).includes('test-secret-only-on-server'));
  } finally {
    app.locals.providerFetch = previousFetch;
    if (previousKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = previousKey;
    await new Promise(resolve => server.close(resolve));
  }
});
