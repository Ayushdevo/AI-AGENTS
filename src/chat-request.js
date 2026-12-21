// The proxy accepts only complete historical turns and one pending user turn.
export function validChatRequest(system, messages) {
  if (typeof system !== 'string' || system.length > 8000 ||
      !Array.isArray(messages) || messages.length === 0 ||
      messages.length > 30 || messages.length % 2 !== 1) return false;
  for (let i = 0; i < messages.length; i += 1) {
    const message = messages[i];
    if (!message || message.role !== (i % 2 ? 'assistant' : 'user') ||
        typeof message.content !== 'string' ||
        !message.content.trim() || message.content.length > 8000) return false;
  }
  return true;
}
