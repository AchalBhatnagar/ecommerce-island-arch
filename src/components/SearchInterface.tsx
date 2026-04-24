'use client';
import { useState, useTransition } from 'react';
import type { Product } from '@/lib/types/product';
import type { ProductSearchFilters } from '@/lib/repositories/product.repository';
import { ProductCard } from '@/components/ProductCard';
import { catalogAPI, APIError } from '@/lib/api-client';

// Client-side search against API.
// Phase 6: fetch from API instead of mock repository
async function fetchProducts(query: string, filters: ProductSearchFilters): Promise<Product[]> {
  try {
    const result = await catalogAPI.search(query, filters);
    return result.data;
  } catch (err) {
    if (err instanceof APIError) {
      throw err;
    }
    throw new Error('Search failed');
  }
}

export function SearchInterface() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ProductSearchFilters>({});
  const [results, setResults] = useState<Product[] | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSearch = () => {
    setError(null);
    startTransition(async () => {
      try {
        const products = await fetchProducts(query, filters);
        setResults(products);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults([]);
      }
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

      {error && (
        <div className="search-error" role="alert" aria-label="Search error">
          <p>{error}</p>
        </div>
      )}

      {results !== null && !error && (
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
