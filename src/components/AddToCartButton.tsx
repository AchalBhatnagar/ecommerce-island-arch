'use client';
import { useState } from 'react';
import { emitEvent } from '@ycompany/events';
import { checkoutAPI, APIError } from '@/lib/api-client';

type Props = { productId: string; productName: string };

export function AddToCartButton({ productId, productName }: Props) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddToCart = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Phase 6: call API instead of mock delay
      await checkoutAPI.addToCart(productId, 1);
      
      // Success - emit event for UI updates
      emitEvent('CART_UPDATE', { productId, action: 'ADD', quantity: 1 });
      setAdded(true);
    } catch (err) {
      if (err instanceof APIError) {
        setError(err.message);
      } else {
        setError('Failed to add to cart');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-to-cart-container">
      <button
        className="btn-add-to-cart"
        onClick={handleAddToCart}
        disabled={loading || added}
        aria-busy={loading}
        data-intent="ADD_TO_CART"
        data-payloadproductid={productId}
      >
        {loading ? 'Adding…' : added ? `${productName} added ✓` : 'Add to Cart'}
      </button>
      {error && (
        <div className="add-to-cart-error" role="alert" aria-label="Cart error">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
