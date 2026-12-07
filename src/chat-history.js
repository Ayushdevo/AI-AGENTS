// The proxy accepts 30 messages and at most 64 KiB of JSON.
export function chatPayload(system, history) {
  const turns = history.filter(turn => !turn.localOnly).map(({role, content}) => ({role, content}));
  let messages = turns.slice(-29);
  const encoder = new TextEncoder();
  while (messages.length > 1 &&
         encoder.encode(JSON.stringify({system, messages})).length > 64 * 1024) {
    messages = messages.slice(2);
  }
  return {system, messages};
}
