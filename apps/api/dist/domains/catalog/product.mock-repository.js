"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockProductRepository = void 0;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Reads from the shared mock JSON file.
// Phase 7: this class is replaced by PrismaProductRepository.
// Do NOT change IProductRepository interface between phases.
const DATA_PATH = path_1.default.resolve(__dirname, '../../data/products.json');
class MockProductRepository {
    constructor() {
        // Read synchronously on startup — acceptable for mock/dev only
        const raw = fs_1.default.readFileSync(DATA_PATH, 'utf-8');
        this.products = JSON.parse(raw);
    }
    async findAll() {
        return this.products;
    }
    async findById(id) {
        return this.products.find(p => p.id === id) ?? null;
    }
    async search(query, filters) {
        let results = [...this.products];
        if (query.trim()) {
            const q = query.toLowerCase();
            results = results.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
        }
        if (filters.category)
            results = results.filter(p => p.category === filters.category);
        if (filters.color)
            results = results.filter(p => p.color === filters.color);
        if (filters.minPrice != null)
            results = results.filter(p => p.price >= filters.minPrice);
        if (filters.maxPrice != null)
            results = results.filter(p => p.price <= filters.maxPrice);
        if (filters.discountOnly)
            results = results.filter(p => p.discountPercent > 0);
        return results;
    }
}
exports.MockProductRepository = MockProductRepository;
