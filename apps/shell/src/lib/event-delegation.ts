// Shell-level event delegation.
// Registers ONE listener at document level BEFORE any plugin loads.
// Captures clicks on [data-intent] elements immediately, queues them,
// and drains the queue once the relevant plugin hydrates.
// This satisfies the <100ms INP requirement from the DAR.

type IntentEntry = {
  type: string;
  target: EventTarget | null;
  payload: Record<string, string>;
  timestamp: number;
};

const intentQueue: IntentEntry[] = [];

export function initEventDelegation(): void {
  if (typeof window === 'undefined') return;

  document.addEventListener('click', (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest('[data-intent]') as HTMLElement | null;
    if (!el) return;

    const intentType = el.dataset.intent!;
    const payload: Record<string, string> = {};

    // Collect all data-payload-* attributes as key/value pairs
    Object.entries(el.dataset).forEach(([key, val]) => {
      if (key.startsWith('payload') && key !== 'payload') {
        const payloadKey = key.replace('payload', '').toLowerCase();
        payload[payloadKey] = val ?? '';
      }
    });

    // Immediate visual feedback — spinner on the clicked element
    el.setAttribute('data-loading', 'true');
    el.setAttribute('aria-busy', 'true');

    intentQueue.push({ type: intentType, target: e.target, payload, timestamp: Date.now() });
  }, { capture: true });
}

export function drainIntentQueue(intentType: string, handler: (entry: IntentEntry) => void): void {
  const remaining: IntentEntry[] = [];
  intentQueue.forEach(entry => {
    if (entry.type === intentType) handler(entry);
    else remaining.push(entry);
  });
  intentQueue.length = 0;
  remaining.forEach(e => intentQueue.push(e));
}
