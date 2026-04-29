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
    /* :host block — inherit shell tokens via CSS custom property inheritance */
    :host {
      display: block;
      container-type: inline-size;
      /* Inherit all visual tokens from shell */
      background: var(--color-primary);
      color: var(--color-primary-fg);
      padding: var(--space-4) var(--space-8);
      font-family: var(--font-body);
      font-size: var(--text-base);
      line-height: var(--leading-base);
      transition: background var(--transition-theme), color var(--transition-theme);
    }
    :host([hidden]) { display: none; }

    .offers-banner {
      display: flex;
      gap: var(--space-6);
      flex-wrap: wrap;
      align-items: flex-start;
    }

    /* CSS @container — responds to slot width, not viewport */
    @container (max-width: 600px) {
      :host { padding: var(--space-4); }
      .offers-banner { 
        flex-direction: column; 
        gap: var(--space-4);
      }
    }

    .offer-item {
      flex: 1 1 280px;
      display: flex;
      flex-direction: column;
      padding: 1rem;
      gap: var(--space-2);
      position: relative;
    }

    .offer-title {
      font-family: var(--font-ui);
      font-size: var(--text-base);
      font-weight: 600;
      letter-spacing: var(--tracking-wide);
      text-transform: uppercase;
      color: var(--color-primary-fg);
      line-height: var(--leading-snug);
    }

    .offer-description {
      font-family: var(--font-body);
      font-size: var(--text-sm);
      line-height: var(--leading-base);
      color: var(--color-primary-fg);
      opacity: 0.9;
    }

    .offer-cta {
      display: inline-block;
      padding: var(--space-2) var(--space-4);
      background: var(--color-primary-fg);
      color: var(--color-primary);
      font-family: var(--font-ui);
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      text-decoration: none;
      letter-spacing: var(--tracking-widest);
      align-self: flex-start;
      margin-top: var(--space-2);
      border-radius: var(--radius-base);
      transition: 
        background var(--transition-base),
        color var(--transition-base),
        transform var(--transition-fast);
    }

    .offer-cta:hover {
      transform: translateY(-1px);
      background: var(--color-accent);
      color: var(--color-primary-fg);
    }

    .offer-dismiss {
      position: absolute;
      top: 0;
      right: 0;
      background: none;
      border: none;
      color: var(--color-primary-fg);
      opacity: 0.6;
      cursor: pointer;
      font-size: var(--text-base);
      padding: 0;
      width: var(--space-6);
      height: var(--space-6);
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-base);
      transition: opacity var(--transition-fast), background var(--transition-fast);
    }

    .offer-dismiss:hover {
      opacity: 1;
      background: rgba(255, 255, 255, 0.1);
    }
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
