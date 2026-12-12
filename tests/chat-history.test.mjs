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

test('rejects a single message only when the complete wire payload is too big', () => {
  const content = '🙂'.repeat(8192);
  const history = [{role: 'user', content}];
  assert.equal(chatPayload('system', history).messages[0].content, content);
  assert.throws(() => chatPayload('system', [{role:'user', content: content.repeat(2)}]), /too large/);
});

test('the retained conversation does not start with an orphaned assistant reply', () => {
  const contents = [
    {role: 'assistant', content: 'previous reply'},
    {role: 'user', content: 'latest question'},
  ];
  assert.deepEqual(chatPayload('', contents).messages, contents.slice(1));
});
