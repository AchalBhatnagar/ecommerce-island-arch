import { catalogAPI } from '@/lib/api-client';
import { ProductCard } from '@/components/ProductCard';
import { OffersMount } from '@/components/OffersMount';

export default async function HomePage() {
  // SSR fetch — runs on server, data available at render time
  const { data: products } = await catalogAPI.getAll();

  return (
    <main className="page-home">
      <header className="site-header">
        <h1 className="site-title">YCompany</h1>
        <nav>
          <a href="/search">Search Products</a>
        </nav>
      </header>

      {/* Plugin mount — OffersMount is a client component that registers the WC and renders the tag */}
      <OffersMount />

      <section className="featured-products" aria-labelledby="featured-heading">
        <h2 id="featured-heading">Featured Products</h2>
        <div className="product-grid">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </main>
  );
}
