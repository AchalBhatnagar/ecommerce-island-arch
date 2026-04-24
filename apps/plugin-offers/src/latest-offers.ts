import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

type Offer = {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
};

// Mock offers data — in production, this WC would fetch from /api/catalog/offers
const MOCK_OFFERS: Offer[] = [
  {
    id: 'offer-001',
    title: 'Spring Collection — 20% Off',
    description: 'Explore our new spring knitwear and save 20% on all full-price items this weekend.',
    ctaLabel: 'Shop Now',
    ctaHref: '/search?category=knitwear'
  },
  {
    id: 'offer-002',
    title: 'Free Delivery Over £150',
    description: 'Order over £150 and receive complimentary next-day delivery across the UK.',
    ctaLabel: 'View All Products',
    ctaHref: '/search'
  }
];

@customElement('latest-offers')
export class LatestOffers extends LitElement {
  // show/hide support — configurable from shell via attribute
  @property({ type: Boolean, reflect: true }) hidden = false;

  @state() private _dismissed: Set<string> = new Set();

  static styles = css`
    :host { display: block; container-type: inline-size; }
    :host([hidden]) { display: none; }

    .offers-banner {
      background: #1a1a1a;
      color: #fff;
      padding: 1rem 2rem;
      display: flex;
      gap: 1.5rem;
      flex-wrap: wrap;
    }

    /* CSS @container — responds to slot width, not viewport */
    @container (max-width: 600px) {
      .offers-banner { flex-direction: column; padding: 1rem; }
    }

    .offer-item {
      flex: 1 1 280px;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      position: relative;
    }
    .offer-title { font-size: 1rem; font-weight: bold; letter-spacing: 0.05em; }
    .offer-description { font-size: 0.85rem; opacity: 0.8; line-height: 1.5; }
    .offer-cta {
      display: inline-block; padding: 0.4rem 1rem;
      background: #fff; color: #1a1a1a;
      font-size: 0.8rem; text-transform: uppercase; text-decoration: none;
      letter-spacing: 0.05em; align-self: flex-start; margin-top: 0.25rem;
    }
    .offer-dismiss {
      position: absolute; top: 0; right: 0;
      background: none; border: none; color: #aaa;
      cursor: pointer; font-size: 1rem; padding: 0;
    }
    .offer-dismiss:hover { color: #fff; }
  `;

  private _dismissOffer(offerId: string) {
    this._dismissed = new Set([...this._dismissed, offerId]);

    // Emit OFFER_DISMISSED on window — shell listens and reclaims slot
    window.dispatchEvent(new CustomEvent('OFFER_DISMISSED', {
      detail: { offerId, timestamp: Date.now() },
      bubbles: true
    }));

    // Persist to localStorage so it doesn't re-appear on next visit
    try {
      const dismissed = JSON.parse(localStorage.getItem('rimss_dismissed_offers') || '[]');
      localStorage.setItem('rimss_dismissed_offers', JSON.stringify([...dismissed, offerId]));
    } catch {
      // localStorage not available — silent fail
    }
  }

  connectedCallback() {
    super.connectedCallback();
    // Restore dismissed state from localStorage on mount
    try {
      const dismissed = JSON.parse(localStorage.getItem('rimss_dismissed_offers') || '[]');
      this._dismissed = new Set(dismissed);
    } catch {
      // ignore
    }
  }

  render() {
    const visibleOffers = MOCK_OFFERS.filter(o => !this._dismissed.has(o.id));
    if (visibleOffers.length === 0) return html``;

    return html`
      <div class="offers-banner" role="region" aria-label="Latest Offers">
        ${visibleOffers.map(offer => html`
          <div class="offer-item">
            <button
              class="offer-dismiss"
              aria-label="Dismiss ${offer.title}"
              @click=${() => this._dismissOffer(offer.id)}
            >✕</button>
            <p class="offer-title">${offer.title}</p>
            <p class="offer-description">${offer.description}</p>
            <a class="offer-cta" href="${offer.ctaHref}">${offer.ctaLabel}</a>
          </div>
        `)}
      </div>
    `;
  }
}
