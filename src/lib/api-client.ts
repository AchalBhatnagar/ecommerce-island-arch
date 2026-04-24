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
