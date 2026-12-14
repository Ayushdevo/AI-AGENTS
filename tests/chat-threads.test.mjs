import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openThread, editThread, removeThread } from '../src/chat-threads.js';

const adviser = { id: 'a', name: 'A', role: 'adviser' };
const planner = { id: 'b', name: 'B', role: 'planner' };

test('switching agents preserves drafts and keeps replies within their own thread', () => {
  let threads = openThread(openThread({}, adviser), planner);
  threads = editThread(threads, 'a', previous => ({ ...previous, draft: 'a draft', pending: true }));
  threads = editThread(threads, 'b', previous => ({ ...previous, draft: 'b draft' }));
  threads = editThread(threads, 'a', previous => ({
    ...previous, pending: false, messages: [...previous.messages, {role: 'assistant', content: 'a reply'}],
  }));
  assert.equal(openThread(threads, adviser), threads);
  assert.equal(threads.a.draft, 'a draft');
  assert.equal(threads.a.messages.at(-1).content, 'a reply');
  assert.equal(threads.b.draft, 'b draft');
  assert.equal(threads.b.messages.length, 1);
});

test('late updates cannot recreate a deleted thread', () => {
  const threads = removeThread(openThread(openThread({}, adviser), planner), 'a');
  assert.equal(editThread(threads, 'a', () => { throw new Error('should not run'); }), threads);
  assert.deepEqual(Object.keys(threads), ['b']);
});
