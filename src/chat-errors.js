export function chatFailureMessage(status) {
  if (status === 503) return 'Chat is unavailable. Set ANTHROPIC_API_KEY on the server.';
  if (status === 429) return 'Too many requests. Wait a minute and try again.';
  return 'Could not get a reply. Try sending your message again.';
}
