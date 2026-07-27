export interface Product {
  id: number;
  uniqueId: string;
  name: string;
  image: string | null;
  price: number;
  categoryId: number;
  category?: { id: number; name: string; uniqueId: string };
  createdAt: string;
  updatedAt: string;
}

export interface ProductQuery {
  page?: number;
  pageSize?: number;
  sort?: 'asc' | 'desc';
  search?: string;
  category?: string;
}
