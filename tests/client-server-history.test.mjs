import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatPayload} from '../src/chat-history.js';
import {validChatRequest} from '../src/chat-request.js';

test('malformed and sparse historical turns cannot become outbound requests', () => {
  const u = {role:'user', content:'question'};
  const a = {role:'assistant', content:'answer'};
  for (const turns of [[u,u], [u,a,a,u], [u,,u], [{localOnly:'yes'},u]]) {
    assert.throws(() => chatPayload('', turns), /Invalid chat history/);
  }
  const body = chatPayload('', [{localOnly:true},u,a,u]);
  assert.equal(validChatRequest(body.system, body.messages), true);
});
