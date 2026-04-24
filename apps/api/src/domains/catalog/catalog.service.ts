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
