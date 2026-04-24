import { Router, Request, Response } from 'express';

export const checkoutRouter = Router();

// POST /api/checkout/cart — stub endpoint for Phase 6
// TODO Phase 7: implement real cart endpoint with Redis-backed CartService
checkoutRouter.post('/cart', async (req: Request, res: Response) => {
  try {
    const { productId, quantity, action } = req.body;
    
    // Basic validation
    if (!productId || !quantity || !action) {
      return res.status(400).json({ error: 'Missing required fields: productId, quantity, action' });
    }
    
    if (action !== 'ADD') {
      return res.status(400).json({ error: 'Only ADD action supported in Phase 6' });
    }
    
    if (quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be positive' });
    }
    
    // Stub implementation - always succeeds
    // TODO Phase 7: integrate with CartService and Redis
    console.log(`[STUB] Cart action: ${action} ${quantity}x ${productId}`);
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update cart' });
  }
});
