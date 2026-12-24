class ChatReplyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ChatReplyError';
    this.code = code;
  }
}

export function chatReplyFailureCode(error) {
  return error instanceof ChatReplyError ? error.code : 'NO_TEXT';
}

/** Extract the displayable text from the provider's content blocks. */
export function readChatReply(response) {
  // Anthropic can return usable-looking text before reaching its token or
  // tool boundary. The proxy has no continuation or tool execution path.
  if (response?.stop_reason === 'max_tokens') {
    throw new ChatReplyError('REPLY_TOO_LONG', 'The provider reply reached its length limit. Ask for a shorter answer.');
  }
  if (['tool_use', 'pause_turn'].includes(response?.stop_reason)) {
    throw new ChatReplyError('REPLY_INCOMPLETE', 'The provider did not finish the reply. Try asking in a different way.');
  }
  const reply = Array.isArray(response?.content)
    ? response.content
      .filter(part => part?.type === 'text' && typeof part.text === 'string' && part.text.trim())
      .map(part => part.text)
      .join('\n').trim()
    : '';
  if (!reply) throw new ChatReplyError('NO_TEXT', 'The provider returned no text. Try asking in a different way.');
  return reply;
}
