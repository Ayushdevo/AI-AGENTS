import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatReplyFailureCode,readChatReply} from '../src/chat-reply.js';
import {readChatFailure} from '../src/chat-errors.js';

test('provider completion failures map to actionable UI messages, never raw provider text', async () => {
  for (const [stop_reason,expected] of [['max_tokens','REPLY_TOO_LONG'],['tool_use','REPLY_INCOMPLETE'],['end_turn','NO_TEXT']]) {
    let code;
    try { readChatReply({stop_reason,content:[]}); } catch (error) { code=chatReplyFailureCode(error); }
    assert.equal(code,expected);
    const message=await readChatFailure(Response.json({code,error:'PRIVATE_PROVIDER_DATA'},{status:502}));
    assert.doesNotMatch(message,/PRIVATE_PROVIDER_DATA/);
    assert.match(message,/length limit|did not finish|no text/);
  }
  assert.match(await readChatFailure(new Response('not json',{status:502})),/Could not get a reply/);
  assert.match(await readChatFailure(Response.json({code:'OTHER',error:'secret'},{status:502})),/Could not get a reply/);
});
