import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatPayload} from '../src/chat-history.js';

test('long conversations keep recent complete turns within both proxy limits', () => {
  for (const text of ['ok', '🙂'.repeat(1900)]) {
    const history = Array.from({length: 61}, (_, i) => ({
      role: i % 2 ? 'assistant' : 'user', content: text + i
    }));
    const body = chatPayload('system', [{localOnly: true}, ...history]);
    assert.ok(body.messages.length <= 30);
    assert.ok(Buffer.byteLength(JSON.stringify(body)) <= 64 * 1024);
    assert.equal(body.messages[0].role, 'user');
    assert.deepEqual(body.messages.at(-1), history.at(-1));
    assert.equal(history.length, 61);
  }
});
