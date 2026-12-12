export function submitsChat(event) {
  return event.key === 'Enter' && !event.shiftKey && !event.repeat &&
    !event.nativeEvent?.isComposing && event.nativeEvent?.keyCode !== 229;
}
