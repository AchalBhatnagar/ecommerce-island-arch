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
