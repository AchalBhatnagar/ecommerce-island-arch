import { MockProductRepository } from '@/lib/repositories/product.repository';

describe('MockProductRepository', () => {
  const repo = new MockProductRepository();

  test('findAll returns all 4 mock products', async () => {
    const products = await repo.findAll();
    expect(products).toHaveLength(4);
    expect(products[0]).toHaveProperty('id');
    expect(products[0]).toHaveProperty('sku');
  });

  test('findById returns correct product', async () => {
    const product = await repo.findById('p-001');
    expect(product).not.toBeNull();
    expect(product!.name).toBe('Classic Moleskin Jacket');
  });

  test('findById returns null for unknown id', async () => {
    const product = await repo.findById('not-real');
    expect(product).toBeNull();
  });

  test('search filters by category', async () => {
    const results = await repo.search('', { category: 'jackets' });
    expect(results.every(p => p.category === 'jackets')).toBe(true);
  });

  test('search filters discountOnly', async () => {
    const results = await repo.search('', { discountOnly: true });
    expect(results.every(p => p.discountPercent > 0)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
  });
});
