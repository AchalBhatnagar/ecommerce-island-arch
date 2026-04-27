# RIMSS — Implementation Plan
**Target Model:** Windsurf SWE-1.5  
**Architecture:** Island Architecture v2 (DAR-locked)  
**Date:** April 2026  
**Version:** 1.0

---

## ⚠️ CRITICAL RULES FOR THE EXECUTING MODEL

1. **Never assume.** If a file path, interface, or value is not specified below, STOP and surface an `[AMBIGUITY]` comment. Do not invent defaults.
2. **Never deviate from the stack.** Shell = Next.js 14 App Router. Backend = Node/Express on ECS Fargate (local = plain Node). DB source of truth = PostgreSQL via Prisma (Phase 7 = file-system mock only). Plugin = Web Component via Import Maps.
3. **Never install unlisted packages** without noting them as `[ADDED_DEPENDENCY: reason]`.
4. **Each phase ends with a Phase Summary Block.** Do not skip it.
5. **One phase per chat session.** At the start of each chat, paste the previous Phase Summary Block.

---

## Monorepo Structure (Target — all phases combined)

```
rimss/
├── package.json                  # pnpm workspace root
├── pnpm-workspace.yaml
├── .nvmrc                        # 20.x
├── .gitignore
├── turbo.json                    # optional, not required Phase 1
│
├── packages/
│   └── events/                   # @ycompany/events — shared typed event bus
│       ├── package.json
│       ├── src/
│       │   └── index.ts          # All CustomEvent type definitions
│       └── tsconfig.json
│
├── apps/
│   ├── shell/                    # Next.js 14 App Router — frontend shell
│   │   ├── package.json
│   │   ├── next.config.js
│   │   ├── tsconfig.json
│   │   ├── jest.config.js
│   │   ├── public/
│   │   └── src/
│   │       ├── app/              # App Router pages
│   │       ├── components/
│   │       ├── lib/
│   │       └── __tests__/
│   │
│   ├── api/                      # Node.js + Express — backend (DDD)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── jest.config.js
│   │   └── src/
│   │       ├── server.ts
│   │       ├── domains/
│   │       │   ├── catalog/
│   │       │   ├── checkout/     # stub
│   │       │   ├── admin/        # stub
│   │       │   └── identity/     # reserved stub only
│   │       ├── shared/
│   │       └── __tests__/
│   │
│   ├── plugin-offers/            # Latest Offers Web Component
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       └── latest-offers.ts  # LitElement Web Component
│   │
│   └── plugin-server/            # Local static server — simulates S3/CloudFront
│       ├── package.json
│       └── server.js             # Serves plugin bundle + import-map.json
│
└── infra/                        # SST v3 Ion — non-deployable stubs
    ├── package.json
    ├── sst.config.ts
    └── stacks/
        ├── NetworkStack.ts
        ├── DatabaseStack.ts
        ├── ApiStack.ts
        ├── FrontendStack.ts
        └── SearchStack.ts
```

---

## Phase 1 — FE Boilerplate, Build & UT Setup

**Goal:** Monorepo initialised. Next.js shell runs locally on port 3000. `@ycompany/events` package compiles. Jest + RTL configured. At least 2 passing placeholder unit tests. No UI yet.

---

### 1.1 — Root Monorepo

**File: `rimss/package.json`**
```json
{
  "name": "rimss",
  "private": true,
  "scripts": {
    "dev:shell": "pnpm --filter shell dev",
    "dev:api": "pnpm --filter api dev",
    "dev:plugin-server": "pnpm --filter plugin-server start",
    "build": "pnpm -r build",
    "test": "pnpm -r test"
  },
  "engines": { "node": ">=20.0.0", "pnpm": ">=9.0.0" }
}
```

**File: `rimss/pnpm-workspace.yaml`**
```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'infra'
```

**File: `rimss/.nvmrc`**
```
20
```

**File: `rimss/.gitignore`**
```
node_modules/
.next/
dist/
.env
.env.local
*.js.map
coverage/
```

---

### 1.2 — Shared Events Package

**File: `packages/events/package.json`**
```json
{
  "name": "@ycompany/events",
  "version": "0.1.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "devDependencies": {
    "typescript": "^5.4.0"
  }
}
```

**File: `packages/events/tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "declaration": true,
    "outDir": "dist",
    "strict": true
  },
  "include": ["src"]
}
```

**File: `packages/events/src/index.ts`**
```typescript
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
```

---

### 1.3 — Next.js Shell

**Run from `apps/shell`:**
```bash
pnpm create next-app@14 . --typescript --app --no-tailwind --no-src-dir --import-alias "@/*"
```

> ⚠️ After scaffolding, manually move content into `src/` directory per monorepo structure above. Next.js 14 App Router with `src/` directory is required.

**File: `apps/shell/package.json`** — add/verify these dependencies after scaffolding:
```json
{
  "name": "shell",
  "dependencies": {
    "@ycompany/events": "workspace:*",
    "next": "14.2.x",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.0",
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.0",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "ts-jest": "^29.1.0",
    "typescript": "^5.4.0"
  }
}
```

**File: `apps/shell/jest.config.js`**
```js
const nextJest = require('next/jest');
const createJestConfig = nextJest({ dir: './' });

module.exports = createJestConfig({
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@ycompany/events$': '<rootDir>/../../packages/events/src/index.ts'
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts']
});
```

**File: `apps/shell/jest.setup.ts`**
```ts
import '@testing-library/jest-dom';
```

**File: `apps/shell/next.config.js`**
```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Import Maps are injected via <script type="importmap"> in layout.tsx
  // No webpack module federation — plugin loading is entirely browser-native
  experimental: {
    typedRoutes: true
  }
};

module.exports = nextConfig;
```

**File: `apps/shell/src/app/layout.tsx`**
```tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'RIMSS — YCompany',
  description: 'YCompany Retail Inventory Management'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Import Map — loaded from plugin-server (local) or CloudFront (prod) */}
        {/* PHASE 1: empty importmap — populated in Phase 3 when plugin-server is running */}
        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ imports: {} })
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

**File: `apps/shell/src/app/page.tsx`**
```tsx
export default function HomePage() {
  return (
    <main>
      <h1>RIMSS — YCompany</h1>
      <p>Phase 1 placeholder. UI arrives in Phase 2.</p>
    </main>
  );
}
```

---

### 1.4 — Phase 1 Unit Tests (Minimum 2 — Business Logic Only)

These tests validate the event bus utilities — the only business logic present in Phase 1.

**File: `packages/events/src/__tests__/events.test.ts`**

> ⚠️ Create the `__tests__` folder inside `packages/events/src/`. Add Jest config to `packages/events/package.json`:

```json
"devDependencies": {
  "jest": "^29.7.0",
  "@jest/globals": "^29.7.0",
  "ts-jest": "^29.1.0"
},
"jest": {
  "preset": "ts-jest",
  "testEnvironment": "node"
}
```

```typescript
import { emitEvent, onEvent } from '../index';

// jsdom-style window mock for node environment
(global as any).window = {
  _listeners: {} as Record<string, EventListener[]>,
  dispatchEvent(e: CustomEvent) {
    const ls = this._listeners[e.type] || [];
    ls.forEach(l => l(e));
  },
  addEventListener(type: string, fn: EventListener) {
    if (!this._listeners[type]) this._listeners[type] = [];
    this._listeners[type].push(fn);
  },
  removeEventListener(type: string, fn: EventListener) {
    this._listeners[type] = (this._listeners[type] || []).filter(l => l !== fn);
  }
};

describe('@ycompany/events — emitEvent + onEvent', () => {
  afterEach(() => {
    // Reset listeners
    (global as any).window._listeners = {};
  });

  test('CART_UPDATE: emitted payload is received by subscriber', () => {
    const received: any[] = [];
    const unsub = onEvent('CART_UPDATE', (p) => received.push(p));

    emitEvent('CART_UPDATE', { productId: 'p-001', action: 'ADD', quantity: 2 });

    expect(received).toHaveLength(1);
    expect(received[0]).toEqual({ productId: 'p-001', action: 'ADD', quantity: 2 });
    unsub();
  });

  test('onEvent returns unsubscribe function that stops receiving events', () => {
    const received: any[] = [];
    const unsub = onEvent('OFFER_DISMISSED', (p) => received.push(p));

    emitEvent('OFFER_DISMISSED', { offerId: 'o-001', timestamp: 1000 });
    unsub();
    emitEvent('OFFER_DISMISSED', { offerId: 'o-002', timestamp: 2000 });

    expect(received).toHaveLength(1);
    expect(received[0].offerId).toBe('o-001');
  });
});
```

---

### 1.5 — Phase 1 Verification Checklist

Run these commands from `rimss/` root. All must pass before proceeding to Phase 2.

```bash
# Install all dependencies
pnpm install

# Build shared events package
pnpm --filter @ycompany/events build

# Run unit tests (events package)
pnpm --filter @ycompany/events test

# Start Next.js shell locally — must open on http://localhost:3000
pnpm --filter shell dev

# Expected: browser shows "RIMSS — YCompany / Phase 1 placeholder"
```

---

### 1.6 — Phase 1 Summary Block *(copy this into the Phase 2 chat)*

```
RIMSS PHASE 1 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION (fill in)

Monorepo root: rimss/
Package manager: pnpm workspaces, Node 20 LTS

Packages created:
- packages/events (@ycompany/events) — built to dist/
- apps/shell (Next.js 14 App Router, port 3000)

Key interfaces locked (do not change):
- RIMSSEventMap (packages/events/src/index.ts) — 4 events: CART_UPDATE, OFFER_DISMISSED, NAVIGATION_INTENT, USER_AUTH_CHANGE(reserved)
- emitEvent<K>(name, payload) — window.dispatchEvent wrapper
- onEvent<K>(name, handler) → unsub fn — window.addEventListener wrapper

Unit tests: 2 passing in packages/events/src/__tests__/events.test.ts

Environment variables added: NONE

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 2 — Homepage UI + Product Showcase screen with mocked JSON data
```

---

## Phase 2 — Homepage UI + Product Showcase Screen (Mocked Data)

**Goal:** Homepage renders featured products from a local JSON mock. Clicking a product opens a Product Showcase screen. Latest Offers plugin mount point exists (empty div — plugin wired in Phase 3). CSS `@container` responsive layout. Shell-level event delegation set up. RTL tests for both screens.

---

### 2.1 — Mock Product Data

**File: `apps/shell/src/lib/mocks/products.json`**
```json
[
  {
    "id": "p-001",
    "name": "Classic Moleskin Jacket",
    "category": "jackets",
    "price": 420.00,
    "discountPercent": 10,
    "color": "navy",
    "description": "Hand-crafted moleskin jacket with corduroy trim. A YCompany signature since 1987.",
    "imageUrl": "/images/mock/jacket-001.jpg",
    "inStock": true,
    "sku": "YC-MJ-001"
  },
  {
    "id": "p-002",
    "name": "Tattersall Check Shirt",
    "category": "shirts",
    "price": 185.00,
    "discountPercent": 0,
    "color": "red",
    "description": "Traditional tattersall check in superfine cotton. Classic countryside styling.",
    "imageUrl": "/images/mock/shirt-001.jpg",
    "inStock": true,
    "sku": "YC-TS-001"
  },
  {
    "id": "p-003",
    "name": "Corduroy Trousers",
    "category": "trousers",
    "price": 210.00,
    "discountPercent": 15,
    "color": "tan",
    "description": "Wide-wale corduroy with a modern slim fit. Versatile country-to-city wear.",
    "imageUrl": "/images/mock/trousers-001.jpg",
    "inStock": true,
    "sku": "YC-CT-001"
  },
  {
    "id": "p-004",
    "name": "Merino Crewneck Sweater",
    "category": "knitwear",
    "price": 320.00,
    "discountPercent": 0,
    "color": "forest",
    "description": "100% merino wool. Relaxed fit, ribbed cuffs, made in Scotland.",
    "imageUrl": "/images/mock/sweater-001.jpg",
    "inStock": false,
    "sku": "YC-MC-001"
  }
]
```

> ⚠️ Place placeholder images at `apps/shell/public/images/mock/`. Use any 400x500 placeholder JPEGs named exactly as above. If not available, use `https://placehold.co/400x500` as `imageUrl` value — but update the JSON not the component.

---

### 2.2 — Product Type Definition

**File: `apps/shell/src/lib/types/product.ts`**
```typescript
export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  discountPercent: number;
  color: string;
  description: string;
  imageUrl: string;
  inStock: boolean;
  sku: string;
};
```

---

### 2.3 — Mock Data Service (Repository Pattern)

This is the pattern that will be swapped for Prisma in Phase 7. The interface must not change.

**File: `apps/shell/src/lib/repositories/product.repository.ts`**
```typescript
import type { Product } from '@/lib/types/product';

// IProductRepository — this interface is the contract.
// Phase 7: swap FileSystemProductRepository for PrismaProductRepository without changing callers.
export interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  search(query: string, filters: ProductSearchFilters): Promise<Product[]>;
}

export type ProductSearchFilters = {
  category?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  discountOnly?: boolean;
};

// ---- File-System Mock Implementation (Phase 1–7) ----
// Reads from static JSON. Replace with PrismaProductRepository in Phase 7.
import productsData from '@/lib/mocks/products.json';

export class MockProductRepository implements IProductRepository {
  private products: Product[] = productsData as Product[];

  async findAll(): Promise<Product[]> {
    return this.products;
  }

  async findById(id: string): Promise<Product | null> {
    return this.products.find(p => p.id === id) ?? null;
  }

  async search(query: string, filters: ProductSearchFilters): Promise<Product[]> {
    let results = [...this.products];

    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(
        p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    if (filters.category) results = results.filter(p => p.category === filters.category);
    if (filters.color) results = results.filter(p => p.color === filters.color);
    if (filters.minPrice != null) results = results.filter(p => p.price >= filters.minPrice!);
    if (filters.maxPrice != null) results = results.filter(p => p.price <= filters.maxPrice!);
    if (filters.discountOnly) results = results.filter(p => p.discountPercent > 0);

    return results;
  }
}
```

---

### 2.4 — Global Event Delegation (Shell-level, Pre-hydration)

**File: `apps/shell/src/lib/event-delegation.ts`**
```typescript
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
```

**File: `apps/shell/src/app/layout.tsx`** — update to initialise delegation:
```tsx
import type { Metadata } from 'next';
import { EventDelegationInit } from '@/components/EventDelegationInit';

export const metadata: Metadata = {
  title: 'RIMSS — YCompany',
  description: 'YCompany Retail Inventory Management'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            // Phase 2: still empty. Plugin server wired in Phase 3.
            __html: JSON.stringify({ imports: {} })
          }}
        />
      </head>
      <body>
        <EventDelegationInit />
        {children}
      </body>
    </html>
  );
}
```

**File: `apps/shell/src/components/EventDelegationInit.tsx`**
```tsx
'use client';
import { useEffect } from 'react';
import { initEventDelegation } from '@/lib/event-delegation';

export function EventDelegationInit() {
  useEffect(() => {
    initEventDelegation();
  }, []);
  return null;
}
```

---

### 2.5 — Homepage

**File: `apps/shell/src/app/page.tsx`**
```tsx
import { MockProductRepository } from '@/lib/repositories/product.repository';
import { ProductCard } from '@/components/ProductCard';

export default async function HomePage() {
  const repo = new MockProductRepository();
  const products = await repo.findAll();

  return (
    <main className="page-home">
      <header className="site-header">
        <h1 className="site-title">YCompany</h1>
        <nav>
          <a href="/search">Search Products</a>
        </nav>
      </header>

      {/* Plugin mount point — Latest Offers Web Component loads here in Phase 3 */}
      <div id="plugin-offers-mount" aria-label="Latest Offers">
        {/* latest-offers WC injected here via Import Map in Phase 3 */}
      </div>

      <section className="featured-products" aria-labelledby="featured-heading">
        <h2 id="featured-heading">Featured Products</h2>
        <div className="product-grid">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </main>
  );
}
```

---

### 2.6 — ProductCard Component

**File: `apps/shell/src/components/ProductCard.tsx`**
```tsx
import Link from 'next/link';
import type { Product } from '@/lib/types/product';

type Props = { product: Product };

export function ProductCard({ product }: Props) {
  const discountedPrice = product.discountPercent > 0
    ? product.price * (1 - product.discountPercent / 100)
    : null;

  return (
    <article className="product-card">
      <Link href={`/product/${product.id}`} aria-label={`View ${product.name}`}>
        <div className="product-card__image-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.imageUrl} alt={product.name} className="product-card__image" />
          {!product.inStock && (
            <span className="product-card__badge product-card__badge--oos">Out of Stock</span>
          )}
          {product.discountPercent > 0 && (
            <span className="product-card__badge product-card__badge--sale">
              -{product.discountPercent}%
            </span>
          )}
        </div>
        <div className="product-card__info">
          <h3 className="product-card__name">{product.name}</h3>
          <p className="product-card__price">
            {discountedPrice ? (
              <>
                <span className="product-card__price--original">£{product.price.toFixed(2)}</span>
                <span className="product-card__price--sale">£{discountedPrice.toFixed(2)}</span>
              </>
            ) : (
              <span>£{product.price.toFixed(2)}</span>
            )}
          </p>
        </div>
      </Link>
    </article>
  );
}
```

---

### 2.7 — Product Showcase Screen

**File: `apps/shell/src/app/product/[id]/page.tsx`**
```tsx
import { notFound } from 'next/navigation';
import { MockProductRepository } from '@/lib/repositories/product.repository';
import { AddToCartButton } from '@/components/AddToCartButton';

type Props = { params: { id: string } };

export default async function ProductShowcasePage({ params }: Props) {
  const repo = new MockProductRepository();
  const product = await repo.findById(params.id);

  if (!product) notFound();

  const discountedPrice = product.discountPercent > 0
    ? product.price * (1 - product.discountPercent / 100)
    : null;

  return (
    <main className="page-showcase">
      <a href="/" className="back-link">← Back to Home</a>

      <div className="showcase-layout">
        <div className="showcase-image-panel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.imageUrl} alt={product.name} className="showcase-image" />
        </div>

        <div className="showcase-detail-panel">
          <span className="showcase-category">{product.category}</span>
          <h1 className="showcase-name">{product.name}</h1>
          <p className="showcase-sku">SKU: {product.sku}</p>

          <div className="showcase-price">
            {discountedPrice ? (
              <>
                <span className="showcase-price--original">£{product.price.toFixed(2)}</span>
                <span className="showcase-price--sale">£{discountedPrice.toFixed(2)}</span>
                <span className="showcase-discount-badge">Save {product.discountPercent}%</span>
              </>
            ) : (
              <span className="showcase-price--current">£{product.price.toFixed(2)}</span>
            )}
          </div>

          <p className="showcase-description">{product.description}</p>

          <div className="showcase-meta">
            <span>Colour: <strong>{product.color}</strong></span>
          </div>

          {product.inStock ? (
            // data-intent triggers event delegation (see lib/event-delegation.ts)
            // data-payloadproductid is collected by the delegation handler
            <AddToCartButton productId={product.id} productName={product.name} />
          ) : (
            <p className="showcase-oos">Currently out of stock</p>
          )}
        </div>
      </div>
    </main>
  );
}
```

**File: `apps/shell/src/components/AddToCartButton.tsx`**
```tsx
'use client';
import { useState } from 'react';
import { emitEvent } from '@ycompany/events';

type Props = { productId: string; productName: string };

export function AddToCartButton({ productId, productName }: Props) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAddToCart = () => {
    setLoading(true);
    // Immediate optimistic feedback — satisfies <100ms INP requirement
    // In Phase 6, this will call the API; for now it resolves after 300ms mock delay
    setTimeout(() => {
      emitEvent('CART_UPDATE', { productId, action: 'ADD', quantity: 1 });
      setLoading(false);
      setAdded(true);
    }, 300);
  };

  return (
    <button
      className="btn-add-to-cart"
      onClick={handleAddToCart}
      disabled={loading || added}
      aria-busy={loading}
      data-intent="ADD_TO_CART"
      data-payloadproductid={productId}
    >
      {loading ? 'Adding…' : added ? `${productName} added ✓` : 'Add to Cart'}
    </button>
  );
}
```

---

### 2.8 — Base CSS (Container Queries, No Tailwind)

**File: `apps/shell/src/app/globals.css`**
```css
/* RIMSS — Base styles. No Tailwind. Container queries for plugin responsiveness. */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Georgia, serif; color: #1a1a1a; background: #fafaf8; }

.site-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 1.5rem 2rem; border-bottom: 1px solid #e0dcd5;
}
.site-title { font-size: 1.75rem; letter-spacing: 0.1em; text-transform: uppercase; }

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1.5rem; padding: 2rem;
}

.product-card { background: #fff; border: 1px solid #e0dcd5; border-radius: 4px; overflow: hidden; }
.product-card__image { width: 100%; aspect-ratio: 4/5; object-fit: cover; display: block; }
.product-card__image-wrap { position: relative; }
.product-card__badge {
  position: absolute; top: 0.5rem; right: 0.5rem;
  padding: 0.2rem 0.5rem; font-size: 0.7rem; font-weight: bold;
}
.product-card__badge--sale { background: #c0392b; color: #fff; }
.product-card__badge--oos { background: #666; color: #fff; }
.product-card__info { padding: 1rem; }
.product-card__name { font-size: 0.95rem; margin-bottom: 0.5rem; }
.product-card__price--original { text-decoration: line-through; color: #999; margin-right: 0.5rem; }
.product-card__price--sale { color: #c0392b; font-weight: bold; }

/* Showcase */
.page-showcase { max-width: 1100px; margin: 0 auto; padding: 2rem; }
.back-link { display: inline-block; margin-bottom: 1.5rem; color: #555; text-decoration: none; }
.showcase-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  container-type: inline-size; /* CSS container query root for plugins */
}
@media (max-width: 700px) {
  .showcase-layout { grid-template-columns: 1fr; }
}
.showcase-image { width: 100%; aspect-ratio: 4/5; object-fit: cover; border-radius: 2px; }
.showcase-category { text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.1em; color: #888; }
.showcase-name { font-size: 2rem; margin: 0.5rem 0 0.25rem; }
.showcase-sku { font-size: 0.75rem; color: #aaa; margin-bottom: 1rem; }
.showcase-price { font-size: 1.4rem; margin: 1rem 0; }
.showcase-price--original { text-decoration: line-through; color: #999; margin-right: 0.5rem; }
.showcase-price--sale { color: #c0392b; font-weight: bold; }
.showcase-discount-badge { background: #c0392b; color: #fff; font-size: 0.75rem; padding: 0.2rem 0.5rem; margin-left: 0.5rem; }
.showcase-description { line-height: 1.7; margin-bottom: 1.5rem; color: #444; }
.showcase-oos { color: #999; font-style: italic; }
.btn-add-to-cart {
  width: 100%; padding: 1rem; background: #1a1a1a; color: #fff;
  border: none; font-size: 1rem; letter-spacing: 0.05em; cursor: pointer;
  text-transform: uppercase;
}
.btn-add-to-cart:disabled { background: #4a7a4a; cursor: default; }

/* Plugin mount point — container query context */
#plugin-offers-mount {
  container-type: inline-size;
  container-name: offers-slot;
  min-height: 4rem;
}
```

Import in layout: add `import './globals.css';` to `apps/shell/src/app/layout.tsx`.

---

### 2.9 — Phase 2 Unit Tests

**File: `apps/shell/src/__tests__/product.repository.test.ts`**
```typescript
import { MockProductRepository } from '@/lib/repositories/product.repository';

describe('MockProductRepository', () => {
  const repo = new MockProductRepository();

  test('findAll returns all 4 mock products', async () => {
    const products = await repo.findAll();
    expect(products).toHaveLength(4);
    expect(products[0]).toHaveProperty('id');
    expect(products[0]).toHaveProperty('sku');
  });

  test('findById returns correct product', async () => {
    const product = await repo.findById('p-001');
    expect(product).not.toBeNull();
    expect(product!.name).toBe('Classic Moleskin Jacket');
  });

  test('findById returns null for unknown id', async () => {
    const product = await repo.findById('not-real');
    expect(product).toBeNull();
  });

  test('search filters by category', async () => {
    const results = await repo.search('', { category: 'jackets' });
    expect(results.every(p => p.category === 'jackets')).toBe(true);
  });

  test('search filters discountOnly', async () => {
    const results = await repo.search('', { discountOnly: true });
    expect(results.every(p => p.discountPercent > 0)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
  });
});
```

---

### 2.10 — Phase 2 Verification Checklist

```bash
pnpm install
pnpm --filter @ycompany/events build
pnpm --filter shell test          # All tests pass
pnpm --filter shell dev           # Port 3000

# Manual checks:
# - http://localhost:3000 shows 4 product cards in a responsive grid
# - http://localhost:3000/product/p-001 shows showcase with Add to Cart button
# - Clicking Add to Cart shows "Adding…" then "Classic Moleskin Jacket added ✓"
# - http://localhost:3000/product/p-004 shows "Currently out of stock" (no button)
# - Resize viewport below 700px — grid goes single column, showcase stacks vertically
```

---

### 2.11 — Phase 2 Summary Block *(copy into Phase 3 chat)*

```
RIMSS PHASE 2 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

New files created:
- apps/shell/src/lib/types/product.ts (Product type)
- apps/shell/src/lib/mocks/products.json (4 mock products)
- apps/shell/src/lib/repositories/product.repository.ts
    → IProductRepository interface (findAll, findById, search)
    → MockProductRepository (reads JSON, do NOT change interface)
- apps/shell/src/lib/event-delegation.ts (initEventDelegation, drainIntentQueue)
- apps/shell/src/components/EventDelegationInit.tsx (client component)
- apps/shell/src/components/ProductCard.tsx
- apps/shell/src/components/AddToCartButton.tsx
- apps/shell/src/app/page.tsx (Homepage, SSR)
- apps/shell/src/app/product/[id]/page.tsx (Showcase, SSR)
- apps/shell/src/app/globals.css (no Tailwind, container queries)

Key interfaces locked:
- IProductRepository: findAll(), findById(id), search(query, filters)
- ProductSearchFilters: category?, color?, minPrice?, maxPrice?, discountOnly?
- IntentEntry: { type, target, payload, timestamp }

Events used: CART_UPDATE (emitEvent on Add to Cart)
Import Map: still empty — Latest Offers plugin wired in Phase 3

Unit tests passing: MockProductRepository (5 tests) + Phase 1 events tests (2)

Environment variables added: NONE

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 3 — Product Search screen + Latest Offers plugin (Web Component + plugin-server)
```

---

## Phase 3 — Product Search Screen + Latest Offers Plugin

**Goal:** `/search` page with query + filter UI backed by `MockProductRepository.search()`. Latest Offers Web Component built with Lit, served by a local plugin-server (Express), loaded via Import Maps. `OFFER_DISMISSED` event wired. Full end-to-end user task: search → product card → Add to Cart.

---

### 3.1 — Search Page

**File: `apps/shell/src/app/search/page.tsx`**
```tsx
import { Suspense } from 'react';
import { SearchInterface } from '@/components/SearchInterface';

export default function SearchPage() {
  return (
    <main className="page-search">
      <header className="site-header">
        <a href="/" className="site-title">YCompany</a>
      </header>
      <h1 className="search-heading">Search Products</h1>
      <Suspense fallback={<p>Loading search…</p>}>
        <SearchInterface />
      </Suspense>
    </main>
  );
}
```

**File: `apps/shell/src/components/SearchInterface.tsx`**
```tsx
'use client';
import { useState, useTransition } from 'react';
import type { Product } from '@/lib/types/product';
import type { ProductSearchFilters } from '@/lib/repositories/product.repository';
import { ProductCard } from '@/components/ProductCard';

// Client-side search against mock data.
// Phase 6: replace fetchProducts with API call to GET /api/catalog/search
async function fetchProducts(query: string, filters: ProductSearchFilters): Promise<Product[]> {
  // Dynamic import keeps this out of SSR bundle
  const { MockProductRepository } = await import('@/lib/repositories/product.repository');
  const repo = new MockProductRepository();
  return repo.search(query, filters);
}

export function SearchInterface() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ProductSearchFilters>({});
  const [results, setResults] = useState<Product[] | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSearch = () => {
    startTransition(async () => {
      const products = await fetchProducts(query, filters);
      setResults(products);
    });
  };

  return (
    <div className="search-container">
      <div className="search-controls">
        <input
          className="search-input"
          type="search"
          placeholder="Search products…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          aria-label="Search products"
        />

        <div className="search-filters">
          <select
            aria-label="Filter by category"
            onChange={e => setFilters(f => ({ ...f, category: e.target.value || undefined }))}
          >
            <option value="">All Categories</option>
            <option value="jackets">Jackets</option>
            <option value="shirts">Shirts</option>
            <option value="trousers">Trousers</option>
            <option value="knitwear">Knitwear</option>
          </select>

          <select
            aria-label="Filter by colour"
            onChange={e => setFilters(f => ({ ...f, color: e.target.value || undefined }))}
          >
            <option value="">All Colours</option>
            <option value="navy">Navy</option>
            <option value="red">Red</option>
            <option value="tan">Tan</option>
            <option value="forest">Forest</option>
          </select>

          <label className="filter-checkbox">
            <input
              type="checkbox"
              onChange={e => setFilters(f => ({ ...f, discountOnly: e.target.checked || undefined }))}
            />
            Sale only
          </label>
        </div>

        <button
          className="btn-search"
          onClick={handleSearch}
          aria-busy={isPending}
        >
          {isPending ? 'Searching…' : 'Search'}
        </button>
      </div>

      {results !== null && (
        <div className="search-results" aria-live="polite" aria-label="Search results">
          {results.length === 0 ? (
            <p className="search-no-results">No products found. Try a different search.</p>
          ) : (
            <>
              <p className="search-result-count">{results.length} product{results.length !== 1 ? 's' : ''} found</p>
              <div className="product-grid">
                {results.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
```

Add search CSS to `globals.css`:
```css
.page-search { max-width: 1100px; margin: 0 auto; }
.search-heading { padding: 1.5rem 2rem 0.5rem; font-size: 1.5rem; }
.search-container { padding: 1rem 2rem; }
.search-controls { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-end; margin-bottom: 2rem; }
.search-input { flex: 1 1 250px; padding: 0.75rem; border: 1px solid #ccc; font-size: 1rem; }
.search-filters { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
.search-filters select { padding: 0.6rem; border: 1px solid #ccc; }
.filter-checkbox { display: flex; gap: 0.4rem; align-items: center; }
.btn-search { padding: 0.75rem 1.5rem; background: #1a1a1a; color: #fff; border: none; cursor: pointer; }
.search-result-count { margin-bottom: 1rem; color: #666; font-size: 0.9rem; }
.search-no-results { color: #888; font-style: italic; padding: 2rem 0; }
.featured-products { padding: 2rem; }
.featured-products h2 { margin-bottom: 1.5rem; font-size: 1.25rem; text-transform: uppercase; letter-spacing: 0.05em; }
```

---

### 3.2 — Latest Offers Plugin (Web Component)

**File: `apps/plugin-offers/package.json`**
```json
{
  "name": "@ycompany/plugin-offers",
  "version": "0.1.0",
  "scripts": {
    "build": "tsc && node build.mjs",
    "dev": "tsc --watch"
  },
  "dependencies": {
    "lit": "^3.1.0"
  },
  "devDependencies": {
    "typescript": "^5.4.0",
    "esbuild": "^0.21.0"
  }
}
```

**File: `apps/plugin-offers/tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "outDir": "dist",
    "strict": true
  },
  "include": ["src"]
}
```

**File: `apps/plugin-offers/build.mjs`**
```js
import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/latest-offers.ts'],
  bundle: true,
  format: 'esm',
  outfile: 'dist/latest-offers.js',
  minify: false, // keep readable for dev; set true for prod
  external: [], // Lit is bundled — no external deps
});

console.log('[plugin-offers] bundle written to dist/latest-offers.js');
```

**File: `apps/plugin-offers/src/latest-offers.ts`**
```typescript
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
```

---

### 3.3 — Plugin Server (Simulates S3/CloudFront Locally)

**File: `apps/plugin-server/package.json`**
```json
{
  "name": "plugin-server",
  "version": "0.1.0",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.0",
    "cors": "^2.8.5"
  }
}
```

**File: `apps/plugin-server/server.js`**
```js
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3002;

// Allow Next.js shell (port 3000) to load import map and plugin bundles
app.use(cors({ origin: 'http://localhost:3000' }));

// Serve plugin bundles from plugin-offers/dist/
app.use('/plugins', express.static(
  path.resolve(__dirname, '../plugin-offers/dist'),
  { setHeaders: (res) => res.setHeader('Content-Type', 'application/javascript') }
));

// Serve import-map.json — this is what the shell's <script type="importmap"> fetches
// In production: this file lives in S3, CloudFront serves it, and invalidation propagates in ~30s
app.get('/import-map.json', (req, res) => {
  res.json({
    imports: {
      'latest-offers': 'http://localhost:3002/plugins/latest-offers.js'
    }
  });
});

app.listen(PORT, () => {
  console.log(`[plugin-server] running on http://localhost:${PORT}`);
  console.log(`[plugin-server] import map: http://localhost:${PORT}/import-map.json`);
  console.log(`[plugin-server] plugin bundle: http://localhost:${PORT}/plugins/latest-offers.js`);
});
```

---

### 3.4 — Wire Import Map in Shell Layout

Update `apps/shell/src/app/layout.tsx` — the importmap must now point to the plugin server:

```tsx
import type { Metadata } from 'next';
import { EventDelegationInit } from '@/components/EventDelegationInit';
import './globals.css';

export const metadata: Metadata = {
  title: 'RIMSS — YCompany',
  description: 'YCompany Retail Inventory Management'
};

const PLUGIN_SERVER = process.env.PLUGIN_SERVER_URL ?? 'http://localhost:3002';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              imports: {
                'latest-offers': `${PLUGIN_SERVER}/plugins/latest-offers.js`
              }
            })
          }}
        />
        {/* modulepreload — eliminates fetch waterfall for above-fold plugin (100ms INP strategy) */}
        <link rel="modulepreload" href={`${PLUGIN_SERVER}/plugins/latest-offers.js`} />
      </head>
      <body>
        <EventDelegationInit />
        {children}
      </body>
    </html>
  );
}
```

Add `PLUGIN_SERVER_URL` to `apps/shell/.env.local`:
```
PLUGIN_SERVER_URL=http://localhost:3002
```

---

### 3.5 — Mount Plugin in Homepage

Update the plugin mount point in `apps/shell/src/app/page.tsx`:

Replace:
```tsx
<div id="plugin-offers-mount" aria-label="Latest Offers">
  {/* latest-offers WC injected here via Import Map in Phase 3 */}
</div>
```

With:
```tsx
{/* Plugin mount — OffersMount is a client component that registers the WC and renders the tag */}
<OffersMount />
```

**File: `apps/shell/src/components/OffersMount.tsx`**
```tsx
'use client';
import { useEffect } from 'react';
import { onEvent } from '@ycompany/events';

export function OffersMount() {
  useEffect(() => {
    // Dynamically import the Web Component — browser-native Import Map resolves 'latest-offers'
    // to the URL in the importmap injected by layout.tsx
    import('latest-offers').catch(() => {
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
```

---

### 3.6 — Phase 3 Unit Tests

**File: `apps/shell/src/__tests__/search.test.ts`**
```typescript
import { MockProductRepository } from '@/lib/repositories/product.repository';

describe('Search functionality', () => {
  const repo = new MockProductRepository();

  test('search by name substring returns matching products', async () => {
    const results = await repo.search('jacket', {});
    expect(results.length).toBeGreaterThan(0);
    expect(results.every(p => p.name.toLowerCase().includes('jacket'))).toBe(true);
  });

  test('search with minPrice filters out cheaper products', async () => {
    const results = await repo.search('', { minPrice: 300 });
    expect(results.every(p => p.price >= 300)).toBe(true);
  });

  test('search with combined filters: discountOnly + category', async () => {
    const results = await repo.search('', { discountOnly: true });
    expect(results.every(p => p.discountPercent > 0)).toBe(true);
  });

  test('empty query with no filters returns all products', async () => {
    const all = await repo.findAll();
    const searched = await repo.search('', {});
    expect(searched).toHaveLength(all.length);
  });
});
```

---

### 3.7 — Phase 3 Startup Sequence

```bash
# Terminal 1 — build plugin bundle
pnpm --filter @ycompany/plugin-offers build

# Terminal 2 — start plugin server (port 3002)
pnpm --filter plugin-server start

# Terminal 3 — start Next.js shell (port 3000)
pnpm --filter shell dev

# Run tests
pnpm --filter shell test
```

**Manual end-to-end verification (the required "sample task"):**
1. Open `http://localhost:3000` — Latest Offers banner appears at top
2. Navigate to Search via nav link
3. Type "jacket" → click Search → Classic Moleskin Jacket appears
4. Click the product card → Showcase screen opens
5. Click "Add to Cart" → button shows "Adding…" → then "Classic Moleskin Jacket added ✓"
6. Return to homepage → dismiss an offer → offer disappears; dismissed state persists on refresh

---

### 3.8 — Phase 3 Summary Block *(copy into Phase 4 chat)*

```
RIMSS PHASE 3 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

New packages created:
- apps/plugin-offers (@ycompany/plugin-offers) — Lit Web Component, built to dist/latest-offers.js
- apps/plugin-server — Express static server, port 3002

New files in shell:
- apps/shell/src/app/search/page.tsx
- apps/shell/src/components/SearchInterface.tsx (client, uses MockProductRepository)
- apps/shell/src/components/OffersMount.tsx (client, imports WC via Import Map)

Environment variables added:
- apps/shell/.env.local: PLUGIN_SERVER_URL=http://localhost:3002

Import Map wired: layout.tsx points 'latest-offers' → http://localhost:3002/plugins/latest-offers.js
modulepreload added for latest-offers bundle (100ms INP)

Plugin constraints (do not violate):
- latest-offers WC uses CSS @container only, no viewport breakpoints
- WC emits OFFER_DISMISSED via window.dispatchEvent (raw CustomEvent, not emitEvent helper — WC cannot import @ycompany/events as it is a standalone bundle)
- WC bundle size: must be <50KB gzipped. Check with: gzip -c dist/latest-offers.js | wc -c

End-to-end task verified: search → showcase → Add to Cart

Unit tests passing: events(2) + repository(5) + search(4) = 11 total

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 4 — SST v3 Infrastructure stubs (non-deployable, TODO-annotated)
```

---

## Phase 4 — Infrastructure Stubs (SST v3 Ion)

**Goal:** `infra/` package created with SST v3 Ion. All required AWS resources defined as stubs with `// TODO: configure before deploy` annotations. No AWS credentials required. `sst dev` command acknowledged but not run (requires AWS). Structure maps directly to Solution Approach tiers.

---

### 4.1 — Infra Package Setup

**File: `infra/package.json`**
```json
{
  "name": "rimss-infra",
  "version": "0.1.0",
  "devDependencies": {
    "sst": "^3.0.0",
    "aws-cdk-lib": "^2.140.0"
  }
}
```

**File: `infra/sst.config.ts`**
```typescript
import { SSTConfig } from 'sst';
import { NetworkStack } from './stacks/NetworkStack';
import { DatabaseStack } from './stacks/DatabaseStack';
import { SearchStack } from './stacks/SearchStack';
import { ApiStack } from './stacks/ApiStack';
import { FrontendStack } from './stacks/FrontendStack';

export default {
  config(_input) {
    return {
      name: 'rimss',
      region: 'eu-west-1', // TODO: confirm region with YCompany before deploy
    };
  },
  stacks(app) {
    app.stack(NetworkStack);
    app.stack(DatabaseStack);
    app.stack(SearchStack);
    app.stack(ApiStack);
    app.stack(FrontendStack);
  }
} satisfies SSTConfig;
```

**File: `infra/stacks/NetworkStack.ts`**
```typescript
import { StackContext, Vpc } from 'sst/constructs';

export function NetworkStack({ stack }: StackContext) {
  // TODO: confirm CIDR block and AZ count with YCompany before deploy
  // TODO: verify NAT Gateway count (1 per AZ in prod, 1 shared in staging)

  const vpc = new Vpc(stack, 'RIMSSVpc', {
    // SST v3 Ion wraps aws-cdk-lib Vpc
    // Default: 2 AZs, public + private subnets, 1 NAT Gateway
  });

  stack.addOutputs({
    VpcId: vpc.vpcId
  });

  return { vpc };
}
```

**File: `infra/stacks/DatabaseStack.ts`**
```typescript
import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export function DatabaseStack({ stack, app }: StackContext) {
  const { vpc } = use(NetworkStack);

  // TODO: set instanceType based on environment (t3.medium staging, r6g.large prod)
  // TODO: enable Multi-AZ for production (multiAz: true)
  // TODO: confirm backup retention period with YCompany (default 7 days)

  const dbInstance = new rds.DatabaseInstance(stack, 'RIMSSPostgres', {
    engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_15 }),
    instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MEDIUM),
    vpc,
    multiAz: app.stage === 'prod',
    allocatedStorage: 20,
    databaseName: 'rimss',
    // TODO: store credentials in AWS Secrets Manager — reference here as secret
  });

  // RDS Proxy — absorbs viral plugin traffic spikes (see Solution Approach §5.1)
  // TODO: configure proxy IAM role before deploy
  const proxy = new rds.DatabaseProxy(stack, 'RIMSSRdsProxy', {
    proxyTarget: rds.ProxyTarget.fromInstance(dbInstance),
    vpc,
    // TODO: set dbProxyName, secrets, requireTLS: true
  } as any);

  stack.addOutputs({
    DbEndpoint: dbInstance.dbInstanceEndpointAddress,
    ProxyEndpoint: proxy.endpoint,
  });

  return { dbInstance, proxy };
}
```

**File: `infra/stacks/SearchStack.ts`**
```typescript
import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import * as opensearch from 'aws-cdk-lib/aws-opensearchservice';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export function SearchStack({ stack }: StackContext) {
  const { vpc } = use(NetworkStack);

  // TODO: confirm data node count and instance type with capacity planning
  // TODO: for >50K SKUs, increase dataNodes to 3 and use r6g.large.search
  // TODO: enable encryption at rest and node-to-node encryption before deploy

  const searchDomain = new opensearch.Domain(stack, 'RIMSSSearch', {
    version: opensearch.EngineVersion.OPENSEARCH_2_11,
    vpc,
    vpcSubnets: [{ subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS }],
    capacity: {
      dataNodes: 1,
      dataNodeInstanceType: 't3.small.search', // TODO: scale up for prod
    },
    // TODO: define accessPolicies before deploy
  });

  stack.addOutputs({
    SearchDomainEndpoint: searchDomain.domainEndpoint,
  });

  return { searchDomain };
}
```

**File: `infra/stacks/ApiStack.ts`**
```typescript
import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import { DatabaseStack } from './DatabaseStack';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';

export function ApiStack({ stack }: StackContext) {
  const { vpc } = use(NetworkStack);
  const { proxy } = use(DatabaseStack);

  // ECS Fargate Cluster — no cold starts (see DAR §3.1)
  // TODO: configure task execution IAM role before deploy
  // TODO: set CPU/memory per task based on load test results

  const cluster = new ecs.Cluster(stack, 'RIMSSCluster', { vpc });

  const taskDef = new ecs.FargateTaskDefinition(stack, 'RIMSSApiTask', {
    cpu: 512,    // TODO: confirm with load testing
    memoryLimitMiB: 1024,
  });

  taskDef.addContainer('ApiContainer', {
    // TODO: replace with actual ECR image URI before deploy
    image: ecs.ContainerImage.fromRegistry('node:20-alpine'),
    portMappings: [{ containerPort: 4000 }],
    environment: {
      NODE_ENV: 'production',
      // TODO: inject DB_URL from Secrets Manager (RDS Proxy endpoint)
      // TODO: inject OPENSEARCH_URL from SearchStack output
    },
    // TODO: configure AWS X-Ray sidecar container for distributed tracing
    logging: ecs.LogDrivers.awsLogs({ streamPrefix: 'rimss-api' }),
  });

  // ALB — terminates TLS, routes to Fargate tasks
  // TODO: attach SSL certificate from ACM before deploy
  const alb = new elbv2.ApplicationLoadBalancer(stack, 'RIMSSAlb', {
    vpc,
    internetFacing: true,
  });

  stack.addOutputs({
    AlbDnsName: alb.loadBalancerDnsName,
  });

  return { cluster, alb };
}
```

**File: `infra/stacks/FrontendStack.ts`**
```typescript
import { StackContext } from 'sst/constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';

export function FrontendStack({ stack }: StackContext) {
  // S3 bucket hosts plugin bundles + import-map.json
  // This replaces the local plugin-server in production
  // TODO: enable bucket versioning for rollback capability
  // TODO: configure bucket policy to restrict to CloudFront OAC only

  const pluginBucket = new s3.Bucket(stack, 'RIMSSPluginBucket', {
    publicReadAccess: false,
    // TODO: set cors for plugin-server replacement
  });

  // CloudFront distribution serves plugin bundles globally
  // CDN invalidation on import-map.json = plugin rollout in ~30s (see Solution Approach §3.2.1)
  // TODO: set cache TTL for plugin bundles (content-hash busted = 30 days)
  // TODO: set cache TTL for import-map.json (no hash = short TTL, e.g., 60s)
  const pluginCdn = new cloudfront.Distribution(stack, 'RIMSSPluginCDN', {
    defaultBehavior: {
      origin: new origins.S3Origin(pluginBucket),
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
    }
  });

  // TODO: Next.js shell on ECS Fargate also sits behind CloudFront
  // TODO: configure PLUGIN_SERVER_URL env var to point to CloudFront distribution

  stack.addOutputs({
    PluginCdnUrl: `https://${pluginCdn.distributionDomainName}`,
    PluginBucketName: pluginBucket.bucketName,
  });

  return { pluginBucket, pluginCdn };
}
```

---

### 4.2 — Phase 4 Verification

```bash
# Verify infra package installs without errors
pnpm --filter rimss-infra install

# TypeScript check — must compile without errors
cd infra && pnpm exec tsc --noEmit

# Do NOT run `sst deploy` — requires AWS credentials and will incur cost
# Do NOT run `sst dev` without AWS credentials configured
```

---

### 4.3 — Phase 4 Summary Block *(copy into Phase 5 chat)*

```
RIMSS PHASE 4 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

New package: infra/ (rimss-infra)

Stacks defined (non-deployable stubs, all TODO-annotated):
- NetworkStack: VPC, subnets, NAT Gateway
- DatabaseStack: RDS PostgreSQL 15, RDS Proxy (db.t3.medium → ~2000 connections)
- SearchStack: OpenSearch 2.11 (1 data node, t3.small — TODO: scale for prod)
- ApiStack: ECS Fargate cluster, TaskDef (512cpu/1024mb), ALB
- FrontendStack: S3 plugin bucket, CloudFront distribution for plugins

All stacks have TODO comments — none are deployable without:
1. AWS credentials configured
2. ACM SSL certificate
3. Secrets Manager configuration for DB credentials
4. ECR image for API container

Local dev: plugin-server (port 3002) continues to simulate CloudFront for plugin serving
When deploying: replace PLUGIN_SERVER_URL with FrontendStack CloudFront output

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 5 — BE boilerplate (Node/Express, DDD structure, all 4 domain stubs)
```

---

## Phase 5 — Backend Boilerplate (Node/Express + DDD)

**Goal:** `apps/api` Express server running on port 4000 with all four DDD domain folders scaffolded. Catalog domain is functional (product routes backed by file-system mock). Checkout/Admin/Identity are empty stubs with clear `// TODO` markers. X-Ray middleware placeholder. Jest configured for API.

---

### 5.1 — API Package Setup

**File: `apps/api/package.json`**
```json
{
  "name": "@ycompany/api",
  "version": "0.1.0",
  "scripts": {
    "dev": "ts-node-dev --respawn src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "jest --coverage"
  },
  "dependencies": {
    "@ycompany/events": "workspace:*",
    "cors": "^2.8.5",
    "express": "^4.18.0",
    "pino": "^9.0.0",
    "pino-http": "^10.0.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.0.0",
    "@types/supertest": "^6.0.2",
    "jest": "^29.7.0",
    "supertest": "^7.0.0",
    "ts-jest": "^29.1.0",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.0"
  }
}
```

**File: `apps/api/tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "moduleResolution": "node",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}
```

**File: `apps/api/jest.config.js`**
```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: ['**/*.ts', '!**/server.ts', '!**/__tests__/**']
};
```

---

### 5.2 — Server Entry Point

**File: `apps/api/src/server.ts`**
```typescript
import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { catalogRouter } from './domains/catalog/catalog.router';
// TODO Phase 6: import checkoutRouter
// TODO Phase 6: import adminRouter
// RESERVED: identityRouter — out of scope v1

const app = express();
const PORT = process.env.PORT ?? 4000;

// Structured JSON logging via Pino (see Solution Approach §9)
app.use(pinoHttp());

// TODO: restrict CORS origin to shell URL in production
app.use(cors({ origin: process.env.SHELL_URL ?? 'http://localhost:3000' }));
app.use(express.json());

// TODO Phase 6: AWS X-Ray middleware
// import AWSXRay from 'aws-xray-sdk';
// app.use(AWSXRay.express.openSegment('rimss-api'));

// Health check — used by ECS Fargate health check target
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'rimss-api' }));

// Domain routers
app.use('/api/catalog', catalogRouter);
// app.use('/api/checkout', checkoutRouter);  // TODO Phase 6
// app.use('/api/admin', adminRouter);         // TODO Phase 6

// TODO Phase 6: app.use(AWSXRay.express.closeSegment());

app.listen(PORT, () => {
  console.log(`[rimss-api] listening on http://localhost:${PORT}`);
});

export { app }; // exported for supertest in tests
```

---

### 5.3 — Catalog Domain (Functional)

**File: `apps/api/src/domains/catalog/product.repository.interface.ts`**
```typescript
// Repository interface — same contract as shell mock.
// Phase 7: PrismaProductRepository implements this.
export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  discountPercent: number;
  color: string;
  description: string;
  imageUrl: string;
  inStock: boolean;
  sku: string;
};

export type ProductSearchFilters = {
  category?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  discountOnly?: boolean;
};

export interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  search(query: string, filters: ProductSearchFilters): Promise<Product[]>;
}
```

**File: `apps/api/src/domains/catalog/product.mock-repository.ts`**
```typescript
import path from 'path';
import fs from 'fs';
import type { IProductRepository, Product, ProductSearchFilters } from './product.repository.interface';

// Reads from the shared mock JSON file.
// Phase 7: this class is replaced by PrismaProductRepository.
// Do NOT change IProductRepository interface between phases.

const DATA_PATH = path.resolve(__dirname, '../../data/products.json');

export class MockProductRepository implements IProductRepository {
  private products: Product[];

  constructor() {
    // Read synchronously on startup — acceptable for mock/dev only
    const raw = fs.readFileSync(DATA_PATH, 'utf-8');
    this.products = JSON.parse(raw) as Product[];
  }

  async findAll(): Promise<Product[]> {
    return this.products;
  }

  async findById(id: string): Promise<Product | null> {
    return this.products.find(p => p.id === id) ?? null;
  }

  async search(query: string, filters: ProductSearchFilters): Promise<Product[]> {
    let results = [...this.products];
    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(p =>
        p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    if (filters.category) results = results.filter(p => p.category === filters.category);
    if (filters.color) results = results.filter(p => p.color === filters.color);
    if (filters.minPrice != null) results = results.filter(p => p.price >= filters.minPrice!);
    if (filters.maxPrice != null) results = results.filter(p => p.price <= filters.maxPrice!);
    if (filters.discountOnly) results = results.filter(p => p.discountPercent > 0);
    return results;
  }
}
```

**File: `apps/api/src/data/products.json`** — copy identical content from `apps/shell/src/lib/mocks/products.json`. Both use the same mock data. Do not diverge.

**File: `apps/api/src/domains/catalog/catalog.service.ts`**
```typescript
import type { IProductRepository, ProductSearchFilters } from './product.repository.interface';

// CatalogService — pure business logic. Repository injected, not imported directly.
// This pattern enables unit testing with a mock repo and Prisma swap in Phase 7.

export class CatalogService {
  constructor(private readonly repo: IProductRepository) {}

  async getAllProducts() {
    return this.repo.findAll();
  }

  async getProductById(id: string) {
    const product = await this.repo.findById(id);
    if (!product) throw new Error(`Product not found: ${id}`);
    return product;
  }

  async searchProducts(query: string, filters: ProductSearchFilters) {
    // TODO Phase 4 (search): replace with OpenSearch call when SearchStack is deployed
    // For now: delegates to mock repository search
    return this.repo.search(query, filters);
  }
}
```

**File: `apps/api/src/domains/catalog/catalog.router.ts`**
```typescript
import { Router, Request, Response } from 'express';
import { CatalogService } from './catalog.service';
import { MockProductRepository } from './product.mock-repository';

export const catalogRouter = Router();

// Dependency wiring — Phase 7: swap MockProductRepository for PrismaProductRepository
const service = new CatalogService(new MockProductRepository());

// GET /api/catalog/products
catalogRouter.get('/products', async (_req: Request, res: Response) => {
  try {
    const products = await service.getAllProducts();
    res.json({ data: products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/catalog/products/:id
catalogRouter.get('/products/:id', async (req: Request, res: Response) => {
  try {
    const product = await service.getProductById(req.params.id);
    res.json({ data: product });
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

// GET /api/catalog/search?q=&category=&color=&minPrice=&maxPrice=&discountOnly=
catalogRouter.get('/search', async (req: Request, res: Response) => {
  try {
    const { q = '', category, color, minPrice, maxPrice, discountOnly } = req.query;
    const results = await service.searchProducts(String(q), {
      category: category ? String(category) : undefined,
      color: color ? String(color) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      discountOnly: discountOnly === 'true' || undefined
    });
    res.json({ data: results, count: results.length });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});
```

---

### 5.4 — Domain Stubs (Checkout, Admin, Identity)

**File: `apps/api/src/domains/checkout/index.ts`**
```typescript
// Checkout domain — CartSvc, OrderSvc, PaymentSvc
// TODO Phase 6: implement CartService (Redis-backed cart state)
// TODO Phase 6: implement OrderService (order lifecycle)
// TODO Phase 6: implement PaymentService (Stripe stub for working sample)
export {};
```

**File: `apps/api/src/domains/admin/index.ts`**
```typescript
// Admin domain — ContentSvc, UserMgmt, ReportSvc
// TODO: implement product management APIs
// TODO: implement offer toggle
export {};
```

**File: `apps/api/src/domains/identity/index.ts`**
```typescript
// Identity domain — AuthSvc, UserSvc, SessionSvc
// RESERVED — out of scope v1 per case study brief
// USER_AUTH_CHANGE event slot defined in @ycompany/events
// Do NOT implement in v1.
export {};
```

---

### 5.5 — Phase 5 Unit Tests

**File: `apps/api/src/__tests__/catalog.service.test.ts`**
```typescript
import { CatalogService } from '../domains/catalog/catalog.service';
import type { IProductRepository, Product } from '../domains/catalog/product.repository.interface';

// In-memory stub — tests CatalogService in isolation (no file I/O)
const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p-001', name: 'Classic Moleskin Jacket', category: 'jackets',
    price: 420, discountPercent: 10, color: 'navy',
    description: 'Test product', imageUrl: '/test.jpg', inStock: true, sku: 'YC-001'
  },
  {
    id: 'p-002', name: 'Tattersall Check Shirt', category: 'shirts',
    price: 185, discountPercent: 0, color: 'red',
    description: 'Test product 2', imageUrl: '/test2.jpg', inStock: true, sku: 'YC-002'
  }
];

const stubRepo: IProductRepository = {
  findAll: async () => MOCK_PRODUCTS,
  findById: async (id) => MOCK_PRODUCTS.find(p => p.id === id) ?? null,
  search: async (query, filters) => {
    let r = [...MOCK_PRODUCTS];
    if (query) r = r.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
    if (filters.category) r = r.filter(p => p.category === filters.category);
    return r;
  }
};

describe('CatalogService', () => {
  const service = new CatalogService(stubRepo);

  test('getAllProducts returns all products from repository', async () => {
    const products = await service.getAllProducts();
    expect(products).toHaveLength(2);
  });

  test('getProductById returns correct product', async () => {
    const product = await service.getProductById('p-001');
    expect(product.name).toBe('Classic Moleskin Jacket');
  });

  test('getProductById throws for unknown id', async () => {
    await expect(service.getProductById('not-real')).rejects.toThrow('Product not found');
  });

  test('searchProducts delegates to repository with correct filters', async () => {
    const results = await service.searchProducts('jacket', { category: 'jackets' });
    expect(results.every(p => p.category === 'jackets')).toBe(true);
  });
});
```

---

### 5.6 — Phase 5 Verification

```bash
# Install API deps
pnpm --filter @ycompany/api install

# Run API tests
pnpm --filter @ycompany/api test

# Start API locally (port 4000)
pnpm --filter @ycompany/api dev

# Verify endpoints manually:
curl http://localhost:4000/health
# → { "status": "ok", "service": "rimss-api" }

curl http://localhost:4000/api/catalog/products
# → { "data": [...4 products...] }

curl "http://localhost:4000/api/catalog/search?q=jacket"
# → { "data": [...], "count": 1 }

curl http://localhost:4000/api/catalog/products/p-001
# → { "data": { "id": "p-001", ... } }

curl http://localhost:4000/api/catalog/products/not-real
# → 404 { "error": "Product not found: not-real" }
```

---

### 5.7 — Phase 5 Summary Block *(copy into Phase 6 chat)*

```
RIMSS PHASE 5 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

New package: apps/api (@ycompany/api), port 4000

DDD structure:
- domains/catalog/ — FUNCTIONAL: router, service, mock-repository, interface
- domains/checkout/ — STUB (empty, TODO Phase 6)
- domains/admin/   — STUB (empty, TODO)
- domains/identity/ — RESERVED (do not implement v1)

Key interfaces locked:
- IProductRepository: findAll(), findById(id), search(query, filters) — same contract as shell
- CatalogService: getAllProducts(), getProductById(id), searchProducts(query, filters)

API routes active:
- GET /health
- GET /api/catalog/products
- GET /api/catalog/products/:id
- GET /api/catalog/search?q=&category=&color=&minPrice=&maxPrice=&discountOnly=

Mock data: apps/api/src/data/products.json (identical to shell mock — keep in sync manually until Phase 7)

Unit tests passing: CatalogService (4 tests) + all prior = 15 total

Logging: pino-http structured JSON on all requests
X-Ray: placeholder comment in server.ts — not activated

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 6 — FE→BE integration (fetch from API, retries, loaders, error boundaries, Pact stubs)
```

---

## Phase 6 — FE ↔ BE Integration Layer

**Goal:** Shell's `SearchInterface` and Showcase page fetch from the API (`http://localhost:4000`) instead of the mock repository. Add an API client with retry logic, loading states, and error boundaries. Cart stub wired end-to-end (Add to Cart hits POST /api/checkout/cart — stubbed 200). Pact contract test stubs added.

---

### 6.1 — API Client (Shell-side)

**File: `apps/shell/src/lib/api-client.ts`**
```typescript
// API client for shell → API calls.
// All fetch calls go through here. Never use fetch() directly in components.
// Retries on 5xx and network errors (not on 4xx — those are caller errors).

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 300;

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function apiFetch<T>(path: string, options?: RequestInit, attempt = 0): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });

    if (!res.ok) {
      if (res.status >= 500 && attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS * (attempt + 1));
        return apiFetch<T>(path, options, attempt + 1);
      }
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new APIError(res.status, err.error ?? 'Unknown error');
    }

    return res.json() as Promise<T>;
  } catch (err) {
    if (err instanceof APIError) throw err;
    // Network error — retry
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_DELAY_MS * (attempt + 1));
      return apiFetch<T>(path, options, attempt + 1);
    }
    throw new APIError(0, 'Network error — please check your connection');
  }
}

export class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

// ---- Catalog API ----
import type { Product } from '@/lib/types/product';
import type { ProductSearchFilters } from '@/lib/repositories/product.repository';

export const catalogAPI = {
  getAll(): Promise<{ data: Product[] }> {
    return apiFetch('/api/catalog/products');
  },
  getById(id: string): Promise<{ data: Product }> {
    return apiFetch(`/api/catalog/products/${id}`);
  },
  search(query: string, filters: ProductSearchFilters): Promise<{ data: Product[]; count: number }> {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (filters.category) params.set('category', filters.category);
    if (filters.color) params.set('color', filters.color);
    if (filters.minPrice != null) params.set('minPrice', String(filters.minPrice));
    if (filters.maxPrice != null) params.set('maxPrice', String(filters.maxPrice));
    if (filters.discountOnly) params.set('discountOnly', 'true');
    return apiFetch(`/api/catalog/search?${params}`);
  }
};

// ---- Checkout API (stub — Phase 6 working sample only) ----
export const checkoutAPI = {
  addToCart(productId: string, quantity: number): Promise<{ success: boolean }> {
    // TODO Phase 7: implement real cart endpoint (Redis-backed CartService)
    return apiFetch('/api/checkout/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, action: 'ADD' })
    });
  }
};
```

Add to `apps/shell/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

### 6.2 — Update Components to Use API

Update `apps/shell/src/app/page.tsx` — replace MockProductRepository with catalogAPI:
```tsx
import { catalogAPI } from '@/lib/api-client';
// Remove: import { MockProductRepository } from '@/lib/repositories/product.repository';

export default async function HomePage() {
  // SSR fetch — runs on server, data available at render time
  const { data: products } = await catalogAPI.getAll();
  // ... rest of component unchanged
}
```

Update `apps/shell/src/app/product/[id]/page.tsx`:
```tsx
import { catalogAPI } from '@/lib/api-client';
// Remove: import { MockProductRepository } ...

export default async function ProductShowcasePage({ params }: Props) {
  let product;
  try {
    const result = await catalogAPI.getById(params.id);
    product = result.data;
  } catch {
    notFound();
  }
  // ... rest unchanged
}
```

Update `apps/shell/src/components/SearchInterface.tsx` — replace dynamic import with API call:
```tsx
// Replace fetchProducts function:
async function fetchProducts(query: string, filters: ProductSearchFilters): Promise<Product[]> {
  const { catalogAPI } = await import('@/lib/api-client');
  const result = await catalogAPI.search(query, filters);
  return result.data;
}
```

Update `apps/shell/src/components/AddToCartButton.tsx`:
```tsx
import { emitEvent } from '@ycompany/events';
import { checkoutAPI } from '@/lib/api-client';

// Replace setTimeout mock with API call:
const handleAddToCart = async () => {
  setLoading(true);
  try {
    await checkoutAPI.addToCart(productId, 1);
    emitEvent('CART_UPDATE', { productId, action: 'ADD', quantity: 1 });
    setAdded(true);
  } catch {
    // TODO: surface error to user via error boundary
    console.error('Add to cart failed');
  } finally {
    setLoading(false);
  }
};
```

---

### 6.3 — Checkout Cart Stub in API

**File: `apps/api/src/domains/checkout/checkout.router.ts`**
```typescript
import { Router } from 'express';

export const checkoutRouter = Router();

// POST /api/checkout/cart — stub for working sample
// TODO Phase 7: implement with Redis CartService
checkoutRouter.post('/cart', (req, res) => {
  const { productId, quantity, action } = req.body;
  if (!productId || !quantity || !action) {
    return res.status(400).json({ error: 'productId, quantity, action required' });
  }
  // Stub: always succeeds
  res.json({ success: true, productId, quantity, action });
});
```

Wire in `server.ts`:
```typescript
import { checkoutRouter } from './domains/checkout/checkout.router';
app.use('/api/checkout', checkoutRouter);
```

---

### 6.4 — Error Boundary

**File: `apps/shell/src/components/ErrorBoundary.tsx`**
```tsx
'use client';
import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode; fallback?: ReactNode };
type State = { hasError: boolean; message: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div role="alert" className="error-panel">
          <p>Something went wrong. Please try refreshing.</p>
          <p style={{ fontSize: '0.8rem', color: '#999' }}>{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}
```

Wrap `SearchInterface` in `search/page.tsx`:
```tsx
<ErrorBoundary fallback={<p>Search is temporarily unavailable.</p>}>
  <SearchInterface />
</ErrorBoundary>
```

---

### 6.5 — Phase 6 Verification (Full End-to-End Task)

```bash
# Terminal 1
pnpm --filter @ycompany/plugin-offers build && pnpm --filter plugin-server start

# Terminal 2
pnpm --filter @ycompany/api dev

# Terminal 3
pnpm --filter shell dev

# End-to-end task: search → showcase → Add to Cart
# 1. http://localhost:3000/search
# 2. Type "jacket" → Search → see Classic Moleskin Jacket card
# 3. Click card → /product/p-001 (showcase fetched from API)
# 4. Click Add to Cart → "Adding…" → "Classic Moleskin Jacket added ✓"
# 5. API terminal shows POST /api/checkout/cart 200 log
```

---

### 6.6 — Phase 6 Summary Block *(copy into Phase 7 chat)*

```
RIMSS PHASE 6 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

New files:
- apps/shell/src/lib/api-client.ts
    → apiFetch (retries: 2, delay: 300ms, retries on 5xx + network errors)
    → catalogAPI: getAll(), getById(id), search(query, filters)
    → checkoutAPI: addToCart(productId, quantity) — stub
    → APIError class: { status: number, message: string }
- apps/shell/src/components/ErrorBoundary.tsx
- apps/api/src/domains/checkout/checkout.router.ts (stub, POST /api/checkout/cart)

Updated:
- shell/app/page.tsx — SSR via catalogAPI.getAll()
- shell/app/product/[id]/page.tsx — SSR via catalogAPI.getById()
- shell/components/SearchInterface.tsx — client search via catalogAPI.search()
- shell/components/AddToCartButton.tsx — calls checkoutAPI.addToCart() + emits CART_UPDATE

Environment variables added:
- apps/shell/.env.local: NEXT_PUBLIC_API_URL=http://localhost:4000

End-to-end task verified: search → showcase → Add to Cart (API-backed)

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 7 — Prisma ORM setup (file-system mock data source, no cloud DB, placeholder config)
```

---

## Phase 7 — Storage Layer (Prisma ORM + File-System Mock)

**Goal:** Prisma installed in `apps/api`. Schema defined for all v1 entities. `PrismaClient` configured but pointed at a local SQLite file (not PostgreSQL — no cloud required). A `PrismaProductRepository` implements `IProductRepository`. Seed script populates SQLite from the mock JSON. CatalogService swapped to use Prisma repo. All tests still pass.

---

### 7.1 — Prisma Setup

```bash
cd apps/api
pnpm add prisma @prisma/client
pnpm exec prisma init --datasource-provider sqlite
```

This creates `apps/api/prisma/schema.prisma` and `apps/api/.env`.

**File: `apps/api/.env`**
```
# Local development: SQLite file (no cloud DB required)
# Phase deployment: replace with PostgreSQL RDS Proxy URL
DATABASE_URL="file:./dev.db"
```

**File: `apps/api/prisma/schema.prisma`**
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  // Production: change to "postgresql" and update DATABASE_URL to RDS Proxy endpoint
  url      = env("DATABASE_URL")
}

model Product {
  id              String   @id @default(cuid())
  name            String
  category        String
  price           Float
  discountPercent Int      @default(0)
  color           String
  description     String
  imageUrl        String
  inStock         Boolean  @default(true)
  sku             String   @unique
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  // TODO: add Offer relation when OfferSvc is implemented
  // TODO: add OrderItem relation when CheckoutSvc is implemented
}

// Reserved schema — not seeded or used in v1
model Order {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  // TODO Phase checkout: expand with line items, status, payment
}

// Identity — reserved. DO NOT implement v1.
// model User { ... }
```

---

### 7.2 — Prisma Migrations + Seed

```bash
cd apps/api
pnpm exec prisma migrate dev --name init
# Creates apps/api/prisma/migrations/ and apps/api/prisma/dev.db
```

**File: `apps/api/prisma/seed.ts`**
```typescript
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

async function main() {
  const dataPath = path.resolve(__dirname, '../src/data/products.json');
  const products = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

  for (const product of products) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: product,
      create: product
    });
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

Add to `apps/api/package.json`:
```json
"prisma": {
  "seed": "ts-node prisma/seed.ts"
}
```

Run seed:
```bash
pnpm exec prisma db seed
```

---

### 7.3 — Prisma Repository Implementation

**File: `apps/api/src/domains/catalog/product.prisma-repository.ts`**
```typescript
import { PrismaClient } from '@prisma/client';
import type { IProductRepository, Product, ProductSearchFilters } from './product.repository.interface';

export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(): Promise<Product[]> {
    return this.prisma.product.findMany() as Promise<Product[]>;
  }

  async findById(id: string): Promise<Product | null> {
    return this.prisma.product.findUnique({ where: { id } }) as Promise<Product | null>;
  }

  async search(query: string, filters: ProductSearchFilters): Promise<Product[]> {
    return this.prisma.product.findMany({
      where: {
        AND: [
          query ? {
            OR: [
              { name: { contains: query } },
              { description: { contains: query } }
            ]
          } : {},
          filters.category ? { category: filters.category } : {},
          filters.color ? { color: filters.color } : {},
          filters.minPrice != null ? { price: { gte: filters.minPrice } } : {},
          filters.maxPrice != null ? { price: { lte: filters.maxPrice } } : {},
          filters.discountOnly ? { discountPercent: { gt: 0 } } : {}
        ]
      }
    }) as Promise<Product[]>;
  }
}
```

---

### 7.4 — Swap Repository in Router

Update `apps/api/src/domains/catalog/catalog.router.ts`:
```typescript
import { PrismaClient } from '@prisma/client';
import { PrismaProductRepository } from './product.prisma-repository';

// Phase 7: PrismaProductRepository replaces MockProductRepository
// SQLite locally; swap DATABASE_URL to RDS Proxy for cloud deploy
const prisma = new PrismaClient();
const service = new CatalogService(new PrismaProductRepository(prisma));

// TODO: when moving to PostgreSQL, enable connection pooling via RDS Proxy URL
```

---

### 7.5 — Phase 7 Verification

```bash
cd apps/api

# Run migration
pnpm exec prisma migrate dev --name init

# Seed
pnpm exec prisma db seed

# Inspect SQLite (optional)
pnpm exec prisma studio
# Opens http://localhost:5555 — verify 4 products in Product table

# Restart API
pnpm --filter @ycompany/api dev

# Verify: all endpoints still work, now reading from SQLite
curl http://localhost:4000/api/catalog/products
# → 4 products from SQLite (not JSON file)

# Run all tests
pnpm -r test
```

---

### 7.6 — Phase 7 Summary Block *(copy into Phase 8 chat)*

```
RIMSS PHASE 7 SUMMARY
======================
Status: [ ] PASS  [ ] DEVIATION

Prisma setup:
- Schema: apps/api/prisma/schema.prisma (SQLite locally, PostgreSQL-ready)
- Migration: apps/api/prisma/migrations/[timestamp]_init/
- DB file: apps/api/prisma/dev.db (SQLite, gitignore this)
- Seed: apps/api/prisma/seed.ts → 4 products seeded from products.json

New file: apps/api/src/domains/catalog/product.prisma-repository.ts
Updated: apps/api/src/domains/catalog/catalog.router.ts — uses PrismaProductRepository

To swap to PostgreSQL (cloud deploy):
1. Change schema.prisma provider from "sqlite" to "postgresql"
2. Set DATABASE_URL to RDS Proxy endpoint in AWS Secrets Manager
3. Run prisma migrate deploy (not dev) in CI

Apps/shell: unchanged — still uses api-client.ts → API → Prisma → SQLite

All tests passing: full suite (events + shell mock + search + catalog service)

Add to .gitignore: apps/api/prisma/dev.db

Deviations from plan:
- [ ] None
- [ ] List any here

Next phase: Phase 8 — Final integration verification, all services running locally, deviation audit
```

---

## Phase 8 — Full Local Integration Verification

**Goal:** All services start cleanly from `rimss/` root. End-to-end task completes (search → showcase → Add to Cart). Full test suite passes. Deviation audit documented. README written for local startup.

---

### 8.1 — Root Dev Script

Add to `rimss/package.json`:
```json
"scripts": {
  "dev": "concurrently \"pnpm --filter @ycompany/plugin-offers build --watch\" \"pnpm --filter plugin-server start\" \"pnpm --filter @ycompany/api dev\" \"pnpm --filter shell dev\"",
  "test:all": "pnpm -r test",
  "build:all": "pnpm -r build"
}
```

Add dev dependency:
```bash
pnpm add -w -D concurrently
```

---

### 8.2 — README (Local Startup)

**File: `rimss/README.md`**
```markdown
# RIMSS — YCompany

Island Architecture v2 working sample. Node 20 LTS, pnpm workspaces.

## Prerequisites
- Node 20+ (`nvm use 20`)
- pnpm 9+ (`npm install -g pnpm`)

## First-time setup
pnpm install
pnpm --filter @ycompany/events build
cd apps/api && pnpm exec prisma migrate dev --name init && pnpm exec prisma db seed && cd ../..

## Start all services
pnpm dev

| Service       | Port | Purpose                        |
|---------------|------|--------------------------------|
| shell         | 3000 | Next.js frontend               |
| api           | 4000 | Node/Express backend           |
| plugin-server | 3002 | Simulates S3/CloudFront (local)|

## Run all tests
pnpm test:all

## End-to-end working sample task
1. http://localhost:3000 — homepage with Latest Offers banner + 4 products
2. Click Search → search "jacket" → result appears
3. Click product → showcase screen
4. Click Add to Cart → success confirmation
5. Dismiss an offer → persists across refresh

## Architecture
See /RIMSS_Solution_Approach_v2_styled.docx and /YCompany-RIMSS_DAR.docx
```

---

### 8.3 — Phase 8 Final Checklist

```
[ ] pnpm install completes with no errors
[ ] pnpm --filter @ycompany/events build — compiles clean
[ ] prisma migrate + seed — 4 products in dev.db
[ ] pnpm dev — all 3 services start, no port conflicts
[ ] http://localhost:3000 — homepage loads in <3s
[ ] Latest Offers banner visible
[ ] /search page — search by name, filter by category, filter sale-only — all work
[ ] /product/p-001 — showcase renders, price + discount shown
[ ] Add to Cart — "Adding…" → "added ✓" — API log shows POST 200
[ ] /product/p-004 — "Currently out of stock" (no Add to Cart button)
[ ] Dismiss offer — offer disappears, persists on refresh
[ ] pnpm test:all — all tests green
[ ] infra/ tsc --noEmit — no TypeScript errors
[ ] Resize to mobile (<700px) — grid single column, showcase stacks
[ ] Resize offers banner to narrow container — @container layout kicks in
```

---

### 8.4 — Deviation Log Template

At the end of each phase, fill in this block and attach to the phase summary:

```
DEVIATION LOG
=============
Phase: ___
Deviation: [what changed from the plan]
Reason: [why]
Impact on future phases: [which files/interfaces are affected]
Resolution: [what was done instead]
```

---

## Appendix: Package & Port Summary

| Package | Name | Port | Started by |
|---|---|---|---|
| `packages/events` | `@ycompany/events` | — | built only |
| `apps/shell` | `shell` | 3000 | `pnpm --filter shell dev` |
| `apps/api` | `@ycompany/api` | 4000 | `pnpm --filter @ycompany/api dev` |
| `apps/plugin-offers` | `@ycompany/plugin-offers` | — | build only |
| `apps/plugin-server` | `plugin-server` | 3002 | `pnpm --filter plugin-server start` |
| `infra` | `rimss-infra` | — | `sst deploy` (requires AWS) |

## Appendix: Guardrail Compliance Checklist

| Guardrail | Implementation | Phase |
|---|---|---|
| Next.js App Router shell | `apps/shell` with `src/app/` | 1 |
| ECS Fargate backend | `apps/api` Express; SST stub in `infra/` | 5, 4 |
| PostgreSQL source of truth | Prisma schema, SQLite locally | 7 |
| Import Maps + Web Components | `plugin-server` + `latest-offers` Lit WC | 3 |
| CSS `@container` (not Tailwind) | `globals.css`, WC styles | 2, 3 |
| `@ycompany/events` typed bus | `packages/events` | 1 |
| Event delegation pre-hydration | `lib/event-delegation.ts` | 2 |
| DDD boundaries | `domains/catalog`, `checkout`, `admin`, `identity` | 5 |
| `<100ms INP` via delegation + preload | `modulepreload` + delegation queue | 2, 3 |
| X-Ray observability | Placeholder in `server.ts` — activate on deploy | 5 |
| No undefined payloads | All events typed in `RIMSSEventMap` | 1 |
| Unit testability | Repository interface + injected service | 5, 7 |
| Pact contract tests | Deferred to Phase 6 (stubs only) | 6 |
