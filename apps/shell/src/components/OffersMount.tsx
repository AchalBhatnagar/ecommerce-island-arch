'use client';
import { useEffect } from 'react';
import { onEvent } from '@ycompany/events';

export function OffersMount() {
  useEffect(() => {
    // Dynamically import the Web Component — browser-native Import Map resolves 'latest-offers'
    // to the URL in the importmap injected by layout.tsx
    // Use Function constructor to avoid webpack trying to resolve at build time
    const importPlugin = new Function('return import("latest-offers")');
    importPlugin().catch(() => {
      // Plugin failed to load — graceful degradation, offers slot stays empty
      console.warn('[RIMSS] latest-offers plugin failed to load — offers slot hidden');
    });

    // Listen for OFFER_DISMISSED to reclaim slot when all offers dismissed
    const unsub = onEvent('OFFER_DISMISSED', (_payload) => {
      // Shell can respond to dismissal here (e.g., remove mount point from layout)
      // For Phase 3: no-op — component handles its own visibility via internal state
    });

    return unsub;
  }, []);

  return (
    <div
      id="plugin-offers-mount"
      style={{ containerType: 'inline-size' }}
      aria-label="Latest Offers"
    >
      {/* latest-offers custom element — registered by the WC bundle on import */}
      {/* @ts-expect-error — custom element not in JSX intrinsic elements */}
      <latest-offers />
    </div>
  );
}
