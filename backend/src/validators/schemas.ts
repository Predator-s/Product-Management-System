import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().trim().min(1).optional(),
});

export const updateUserSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  name: z.string().trim().min(1).nullable().optional(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
});

// these come from a form upload, so numbers arrive as text and need converting
export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  price: z.coerce.number().nonnegative('Price must be >= 0'),
  categoryId: z.coerce.number().int().positive(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  price: z.coerce.number().nonnegative().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(['asc', 'desc']).optional(), // price sort
  search: z.string().trim().optional(), // product name
  category: z.string().trim().optional(), // category name
});

export const reportQuerySchema = z.object({
  format: z.enum(['csv', 'xlsx']).default('csv'),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  sort: z.enum(['asc', 'desc']).optional(),
});
