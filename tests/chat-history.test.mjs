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
  const content = '🙂'.repeat(4000);
  const history = [{role: 'user', content}];
  assert.equal(chatPayload('system', history).messages[0].content, content);
  assert.throws(() => chatPayload('s'.repeat(55000), history), /too large/);
});

test('the retained conversation does not start with an orphaned assistant reply', () => {
  const contents = [
    {role: 'assistant', content: 'previous reply'},
    {role: 'user', content: 'latest question'},
  ];
  assert.deepEqual(chatPayload('', contents).messages, contents.slice(1));
});

test('an oversized older provider reply does not break subsequent messages', () => {
  const history = [
    {role: 'user', content: 'please expand'},
    {role: 'assistant', content: 'a'.repeat(8001)},
    {role: 'user', content: 'something else'},
    {role: 'assistant', content: 'short reply'},
    {role: 'user', content: 'a follow-up'},
  ];
  assert.deepEqual(chatPayload('system', history).messages, history.slice(2));
});

test('the current draft is never silently dropped when over the per-message limit', () => {
  const history = [{role: 'user', content: 'a'.repeat(8001)}];
  assert.throws(() => chatPayload('', history), /8,000 characters/);
  assert.deepEqual(chatPayload('', [{role: 'user', content: 'a'.repeat(8000)}]).messages[0].content,
    'a'.repeat(8000));
});


test('empty or assistant-only history fails locally without sending invalid requests', () => {
  for (const history of [[], [{role:'assistant', content:'orphaned'}]]) {
    assert.throws(() => chatPayload('', history), /user message/);
  }
});

test('system prompt limit matches the server contract', () => {
  const history = [{role:'user', content:'hello'}];
  assert.equal(chatPayload('s'.repeat(8000), history).system.length, 8000);
  assert.throws(() => chatPayload('s'.repeat(8001), history), /system prompt/);
});


test('invalid turns fail locally rather than reaching the provider or throwing TypeError', () => {
  const latest = {role:'user',content:'question'};
  for (const invalid of [null, {}, {role:'system',content:'secret'},
    {role:'assistant',content:42}, {role:'user',content:'   '}]) {
    assert.throws(() => chatPayload('', [invalid, latest]), /Invalid chat history/);
  }
  assert.throws(() => chatPayload('', null), /Invalid chat history/);
  assert.deepEqual(chatPayload('', [{localOnly:true}, latest]).messages, [latest]);
});
