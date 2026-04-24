"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogService = void 0;
// CatalogService — pure business logic. Repository injected, not imported directly.
// This pattern enables unit testing with a mock repo and Prisma swap in Phase 7.
class CatalogService {
    constructor(repo) {
        this.repo = repo;
    }
    async getAllProducts() {
        return this.repo.findAll();
    }
    async getProductById(id) {
        const product = await this.repo.findById(id);
        if (!product)
            throw new Error(`Product not found: ${id}`);
        return product;
    }
    async searchProducts(query, filters) {
        // TODO Phase 4 (search): replace with OpenSearch call when SearchStack is deployed
        // For now: delegates to mock repository search
        return this.repo.search(query, filters);
    }
}
exports.CatalogService = CatalogService;
