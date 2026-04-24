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
