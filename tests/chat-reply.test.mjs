import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readChatReply} from '../src/chat-reply.js';

test('provider reply displays meaningful text and skips unrelated response blocks', () => {
  assert.equal(readChatReply({content: [
    {type:'text', text:'one'}, {type:'text', text:'   '}, {type:'metadata', text:'hidden'},
    {type:'text', text:'two\nthree'},
  ]}), 'one\ntwo\nthree');
});

test('missing, nontext, and blank results all explain what the user can try', () => {
  for (const data of [null, {}, {content:[null,{type:'other'}]}, {content:[{type:'text',text:' '}] }]) {
    assert.throws(() => readChatReply(data), /returned no text/);
  }
});


test('blank text blocks do not insert blank lines between usable provider blocks', () => {
  assert.equal(readChatReply({content: [
    {type: 'text', text: 'one'}, {type: 'text', text: ' '},
    {type: 'tool_use', text: 'hidden'}, {type: 'text', text: 'two'},
  ]}), 'one\ntwo');
});
