import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readChatReply} from '../src/chat-reply.js';
test('explicitly incomplete Anthropic responses are not saved as complete replies', () => {
 const content = [{type:'text', text:'Partial answer'}];
 assert.throws(() => readChatReply({content,stop_reason:'max_tokens'}), /length limit/);
 for (const stop_reason of ['tool_use','pause_turn']) {
  assert.throws(() => readChatReply({content,stop_reason}), /did not finish/);
 }
 for (const stop_reason of ['end_turn','stop_sequence',undefined]) {
  assert.equal(readChatReply({content,stop_reason}), 'Partial answer');
 }
});
