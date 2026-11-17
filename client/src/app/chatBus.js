// Tiny event bus so any page can open the floating chat widget.
export const CHAT_OPEN_EVENT = 'rupeesense:chat-open';

export function openChatWidget() {
  window.dispatchEvent(new Event(CHAT_OPEN_EVENT));
}
