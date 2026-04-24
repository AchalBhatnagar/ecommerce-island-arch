import { notFound } from 'next/navigation';
import { catalogAPI } from '@/lib/api-client';
import { AddToCartButton } from '@/components/AddToCartButton';

type Props = { params: { id: string } };

export default async function ProductShowcasePage({ params }: Props) {
  let product;
  try {
    const result = await catalogAPI.getById(params.id);
    product = result.data;
  } catch {
    notFound();
  }

  const discountedPrice = product.discountPercent > 0
    ? product.price * (1 - product.discountPercent / 100)
    : null;

  return (
    <main className="page-showcase">
      <a href="/" className="back-link">← Back to Home</a>

      <div className="showcase-layout">
        <div className="showcase-image-panel">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.imageUrl} alt={product.name} className="showcase-image" />
        </div>

        <div className="showcase-detail-panel">
          <span className="showcase-category">{product.category}</span>
          <h1 className="showcase-name">{product.name}</h1>
          <p className="showcase-sku">SKU: {product.sku}</p>

          <div className="showcase-price">
            {discountedPrice ? (
              <>
                <span className="showcase-price--original">£{product.price.toFixed(2)}</span>
                <span className="showcase-price--sale">£{discountedPrice.toFixed(2)}</span>
                <span className="showcase-discount-badge">Save {product.discountPercent}%</span>
              </>
            ) : (
              <span className="showcase-price--current">£{product.price.toFixed(2)}</span>
            )}
          </div>

          <p className="showcase-description">{product.description}</p>

          <div className="showcase-meta">
            <span>Colour: <strong>{product.color}</strong></span>
          </div>

          {product.inStock ? (
            // data-intent triggers event delegation (see lib/event-delegation.ts)
            // data-payloadproductid is collected by the delegation handler
            <AddToCartButton productId={product.id} productName={product.name} />
          ) : (
            <p className="showcase-oos">Currently out of stock</p>
          )}
        </div>
      </div>
    </main>
  );
}
