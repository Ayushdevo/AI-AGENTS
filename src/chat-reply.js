/** Extract the displayable text from the provider's content blocks. */
export function readChatReply(response) {
  const reply = Array.isArray(response?.content)
    ? response.content
      .filter(part => part?.type === 'text' && typeof part.text === 'string' && part.text.trim())
      .map(part => part.text)
      .join('\n').trim()
    : '';
  if (!reply) throw new Error('The provider returned no text. Try asking in a different way.');
  return reply;
}
