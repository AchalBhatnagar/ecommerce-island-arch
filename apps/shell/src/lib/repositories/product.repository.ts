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
