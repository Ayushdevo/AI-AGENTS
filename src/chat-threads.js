const hasThread = (threads, id) => Object.prototype.hasOwnProperty.call(threads, id);

export function openThread(threads, agent) {
  if (hasThread(threads, agent.id)) return threads;
  return {
    ...threads,
    [agent.id]: {
      messages: [{
        role: 'assistant',
        localOnly: true,
        content: `Hello! I'm ${agent.name}, your ${agent.role}. ${agent.personality ? agent.personality + ' ' : ''}How can I help you today?`,
      }],
      draft: '',
      error: '',
      pending: false,
    },
  };
}

export function editThread(threads, id, edit) {
  if (!hasThread(threads, id)) return threads;
  return { ...threads, [id]: edit(threads[id]) };
}

export function removeThread(threads, id) {
  if (!hasThread(threads, id)) return threads;
  const { [id]: removed, ...remaining } = threads;
  return remaining;
}
