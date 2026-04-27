import Link from 'next/link';
import type { Product } from '@/lib/types/product';

type Props = { product: Product };

export function ProductCard({ product }: Props) {
  const discountedPrice = product.discountPercent > 0
    ? product.price * (1 - product.discountPercent / 100)
    : null;

  return (
    <article className="product-card">
      <Link href={`/product/${product.id}` as any} aria-label={`View ${product.name}`}>
        <div className="product-card__image-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.imageUrl} alt={product.name} className="product-card__image" />
          {!product.inStock && (
            <span className="product-card__badge product-card__badge--oos">Out of Stock</span>
          )}
          {product.discountPercent > 0 && (
            <span className="product-card__badge product-card__badge--sale">
              -{product.discountPercent}%
            </span>
          )}
        </div>
        <div className="product-card__info">
          <h3 className="product-card__name">{product.name}</h3>
          <p className="product-card__price">
            {discountedPrice ? (
              <>
                <span className="product-card__price--original">£{product.price.toFixed(2)}</span>
                <span className="product-card__price--sale">£{discountedPrice.toFixed(2)}</span>
              </>
            ) : (
              <span>£{product.price.toFixed(2)}</span>
            )}
          </p>
        </div>
      </Link>
    </article>
  );
}
