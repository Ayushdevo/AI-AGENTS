import { validChatRequest } from "./chat-request.js";

// The proxy accepts 30 messages and at most 64 KiB of JSON.
const MAX_PAYLOAD = 64 * 1024;
const MAX_MESSAGE_LENGTH = 8000;

export function chatPayload(system, history) {
  if (typeof system !== 'string' || system.length > MAX_MESSAGE_LENGTH) {
    throw new Error('The system prompt is too large or invalid. Use at most 8,000 characters.');
  }
  if (!Array.isArray(history) ||
      Array.from(history).some(turn => !turn || (turn.localOnly !== true &&
        (!['user', 'assistant'].includes(turn.role) ||
          typeof turn.content !== 'string' || !turn.content.trim())))) {
    throw new Error('Invalid chat history. Start a new conversation and try again.');
  }
  const turns = history.filter(turn => turn.localOnly !== true).map(({role, content}) => ({role, content}));
  if (turns.at(-1)?.role !== 'user') {
    throw new Error('Enter a user message before sending the conversation.');
  }
  // Provider replies are displayed in full, but the proxy rejects any
  // individual message above its character limit. Keep the contiguous tail
  // after the most recent oversized turn rather than sending broken pairs.
  let lastOversized = turns.length - 1;
  while (lastOversized >= 0 && turns[lastOversized].content.length <= MAX_MESSAGE_LENGTH) lastOversized--;
  if (lastOversized !== -1 && lastOversized === turns.length - 1) {
    throw new Error('The current message is too large. Shorten it to 8,000 characters or fewer.');
  }
  let messages = turns.slice(Math.max(lastOversized + 1, turns.length - 29));
  // If the caller supplies a history with no initial user turn, drop the orphaned reply.
  while (messages[0]?.role === 'assistant') messages.shift();
  const encoder = new TextEncoder();
  const fits = () => encoder.encode(JSON.stringify({system, messages})).length <= MAX_PAYLOAD;
  while (messages.length > 1 && !fits()) {
    messages = messages.slice(1);
    while (messages[0]?.role === 'assistant') messages.shift();
  }
  if (!fits()) throw new Error('The current message is too large. Shorten it and try again.');
  if (!validChatRequest(system, messages)) {
    throw new Error('Invalid chat history. Start a new conversation and try again.');
  }
  return {system, messages};
}

