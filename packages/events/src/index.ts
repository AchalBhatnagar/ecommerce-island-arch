// @ycompany/events — Shared typed event bus contract
// ALL inter-module communication must use these types. No ad-hoc CustomEvents.

export type CartUpdatePayload = {
  productId: string;
  action: 'ADD' | 'REMOVE';
  quantity: number;
};

export type OfferDismissedPayload = {
  offerId: string;
  timestamp: number;
};

export type NavigationIntentPayload = {
  target: 'SEARCH' | 'SHOWCASE';
  params: Record<string, string>;
};

// Reserved — NOT implemented in v1. Do not implement; type exists for future activation.
export type UserAuthChangePayload = {
  userId: string | null;
  event: 'SIGN_IN' | 'SIGN_OUT';
};

export type RIMSSEventMap = {
  CART_UPDATE: CartUpdatePayload;
  OFFER_DISMISSED: OfferDismissedPayload;
  NAVIGATION_INTENT: NavigationIntentPayload;
  USER_AUTH_CHANGE: UserAuthChangePayload; // reserved
};

export type RIMSSEventName = keyof RIMSSEventMap;

// Helper: emit a typed CustomEvent on window
export function emitEvent<K extends RIMSSEventName>(
  name: K,
  payload: RIMSSEventMap[K]
): void {
  window.dispatchEvent(new CustomEvent(name, { detail: payload, bubbles: true }));
}

// Helper: subscribe to a typed CustomEvent on window
export function onEvent<K extends RIMSSEventName>(
  name: K,
  handler: (payload: RIMSSEventMap[K]) => void
): () => void {
  const listener = (e: Event) => handler((e as CustomEvent).detail);
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}
