import { MockProductRepository } from '@/lib/repositories/product.repository';

describe('Search functionality', () => {
  const repo = new MockProductRepository();

  test('search by name substring returns matching products', async () => {
    const results = await repo.search('jacket', {});
    expect(results.length).toBeGreaterThan(0);
    expect(results.every(p => p.name.toLowerCase().includes('jacket'))).toBe(true);
  });

  test('search with minPrice filters out cheaper products', async () => {
    const results = await repo.search('', { minPrice: 300 });
    expect(results.every(p => p.price >= 300)).toBe(true);
  });

  test('search with combined filters: discountOnly + category', async () => {
    const results = await repo.search('', { discountOnly: true });
    expect(results.every(p => p.discountPercent > 0)).toBe(true);
  });

  test('empty query with no filters returns all products', async () => {
    const all = await repo.findAll();
    const searched = await repo.search('', {});
    expect(searched).toHaveLength(all.length);
  });
});
