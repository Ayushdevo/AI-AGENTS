// The proxy accepts 30 messages and at most 64 KiB of JSON.
const MAX_PAYLOAD = 64 * 1024;

export function chatPayload(system, history) {
  const turns = history.filter(turn => !turn.localOnly).map(({role, content}) => ({role, content}));
  let messages = turns.slice(-29);
  // If the caller supplies a history with no initial user turn, drop the orphaned reply.
  while (messages[0]?.role === 'assistant') messages.shift();
  const encoder = new TextEncoder();
  const fits = () => encoder.encode(JSON.stringify({system, messages})).length <= MAX_PAYLOAD;
  while (messages.length > 1 && !fits()) {
    messages = messages.slice(1);
    while (messages[0]?.role === 'assistant') messages.shift();
  }
  if (!fits()) throw new Error('The current message is too large. Shorten it and try again.');
  return {system, messages};
}
