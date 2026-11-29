import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatFailureMessage } from '../src/chat-errors.js';

test('chat errors distinguish missing server configuration and rate limits', () => {
  assert.match(chatFailureMessage(503), /ANTHROPIC_API_KEY/);
  assert.match(chatFailureMessage(429), /Wait a minute/);
  assert.match(chatFailureMessage(502), /Try sending your message again/);
});
