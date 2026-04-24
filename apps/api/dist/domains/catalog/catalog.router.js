"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.catalogRouter = void 0;
const express_1 = require("express");
const catalog_service_1 = require("./catalog.service");
const product_mock_repository_1 = require("./product.mock-repository");
exports.catalogRouter = (0, express_1.Router)();
// Dependency wiring — Phase 7: swap MockProductRepository for PrismaProductRepository
const service = new catalog_service_1.CatalogService(new product_mock_repository_1.MockProductRepository());
// GET /api/catalog/products
exports.catalogRouter.get('/products', async (_req, res) => {
    try {
        const products = await service.getAllProducts();
        res.json({ data: products });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});
// GET /api/catalog/products/:id
exports.catalogRouter.get('/products/:id', async (req, res) => {
    try {
        const product = await service.getProductById(req.params.id);
        res.json({ data: product });
    }
    catch (err) {
        res.status(404).json({ error: err.message });
    }
});
// GET /api/catalog/search?q=&category=&color=&minPrice=&maxPrice=&discountOnly=
exports.catalogRouter.get('/search', async (req, res) => {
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
    }
    catch (err) {
        res.status(500).json({ error: 'Search failed' });
    }
});
