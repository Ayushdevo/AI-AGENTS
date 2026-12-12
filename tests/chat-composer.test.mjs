import assert from 'node:assert/strict';
import {test} from 'node:test';
import {submitsChat} from '../src/chat-composer.js';

test('Enter sends while Shift Enter, input composition and key repeats do not', () => {
  assert.equal(submitsChat({key:'Enter', nativeEvent:{}}), true);
  for (const event of [
    {key:'Enter',shiftKey:true}, {key:'Enter',repeat:true},
    {key:'Enter',nativeEvent:{isComposing:true}},
    {key:'Enter',nativeEvent:{keyCode:229}}, {key:'Escape'},
  ]) assert.equal(submitsChat(event), false);
});
