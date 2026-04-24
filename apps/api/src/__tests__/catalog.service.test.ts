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
