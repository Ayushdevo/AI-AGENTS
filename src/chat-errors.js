export function chatFailureMessage(status, code) {
  if (status === 502 && code === 'REPLY_TOO_LONG') return 'The reply reached its length limit. Ask for a shorter answer.';
  if (status === 502 && code === 'REPLY_INCOMPLETE') return 'The provider did not finish the reply. Try asking in a different way.';
  if (status === 502 && code === 'NO_TEXT') return 'The provider returned no text. Try asking in a different way.';
  if (status === 504) return 'The provider timed out. Try sending your message again.';
  if (status === 413) return 'This conversation is too large. Shorten your message and retry.';
  if (status === 503) return 'Chat is unavailable. Set ANTHROPIC_API_KEY on the server.';
  if (status === 429) return 'Too many requests. Wait a minute and try again.';
  return 'Could not get a reply. Try sending your message again.';
}

export async function readChatFailure(response) {
  const body = await response.json().catch(() => null);
  // Only static, recognized codes influence the displayed error message.
  return chatFailureMessage(response.status, body?.code);
}
