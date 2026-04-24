// Repository interface — same contract as shell mock.
// Phase 7: PrismaProductRepository implements this.
export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  discountPercent: number;
  color: string;
  description: string;
  imageUrl: string;
  inStock: boolean;
  sku: string;
};

export type ProductSearchFilters = {
  category?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  discountOnly?: boolean;
};

export interface IProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  search(query: string, filters: ProductSearchFilters): Promise<Product[]>;
}
