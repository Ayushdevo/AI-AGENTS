export function submitsChat(event) {
  return event.key === 'Enter' && !event.shiftKey && !event.repeat &&
    !event.isComposing && event.keyCode !== 229 &&
    !event.nativeEvent?.isComposing && event.nativeEvent?.keyCode !== 229;
}
