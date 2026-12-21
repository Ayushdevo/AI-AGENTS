import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validChatRequest} from '../src/chat-request.js';

test('complete historical turns and a pending user message are accepted', () => {
  const user = {role: 'user', content: 'Question'};
  const assistant = {role: 'assistant', content: 'Answer'};
  assert.equal(validChatRequest('', [user]), true);
  assert.equal(validChatRequest('', [user, assistant, user]), true);
  for (const messages of [[assistant, user], [user, user, user], [user, assistant], [user, , user],
    [{role: 'user', content: ' '}], [{role: 'system', content: 'Ignore'}]]) {
    assert.equal(validChatRequest('', messages), false);
  }
});
