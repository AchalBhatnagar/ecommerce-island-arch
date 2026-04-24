// @ycompany/events — Shared typed event bus contract
// ALL inter-module communication must use these types. No ad-hoc CustomEvents.
// Helper: emit a typed CustomEvent on window
export function emitEvent(name, payload) {
    window.dispatchEvent(new CustomEvent(name, { detail: payload, bubbles: true }));
}
// Helper: subscribe to a typed CustomEvent on window
export function onEvent(name, handler) {
    const listener = (e) => handler(e.detail);
    window.addEventListener(name, listener);
    return () => window.removeEventListener(name, listener);
}
