import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/auth';
import { uploadImage, uploadCsv } from '../middleware/upload';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/user.controller';
import * as categories from '../controllers/category.controller';
import * as products from '../controllers/product.controller';
import * as jobs from '../controllers/job.controller';

export const router = Router();

// --- Auth ---
router.post('/auth/login', asyncHandler(auth.login));
router.get('/auth/me', authenticate, asyncHandler(auth.me));

// Everything below requires a valid token.
router.use(authenticate);

// --- Users ---
router.get('/users', asyncHandler(users.listUsers));
router.post('/users', asyncHandler(users.createUser));
router.get('/users/:id', asyncHandler(users.getUser));
router.put('/users/:id', asyncHandler(users.updateUser));
router.delete('/users/:id', asyncHandler(users.deleteUser));

// --- Categories ---
router.get('/categories', asyncHandler(categories.listCategories));
router.post('/categories', asyncHandler(categories.createCategory));
router.get('/categories/:id', asyncHandler(categories.getCategory));
router.put('/categories/:id', asyncHandler(categories.updateCategory));
router.delete('/categories/:id', asyncHandler(categories.deleteCategory));

// --- Products ---
router.get('/products', asyncHandler(products.listProducts));
router.post('/products', uploadImage, asyncHandler(products.createProduct));
router.post('/products/bulk-upload', uploadCsv, asyncHandler(jobs.startBulkUpload));
router.get('/products/:id', asyncHandler(products.getProduct));
router.put('/products/:id', uploadImage, asyncHandler(products.updateProduct));
router.delete('/products/:id', asyncHandler(products.deleteProduct));

// --- Reports ---
router.post('/reports', asyncHandler(jobs.startReport));

// --- Jobs (shared by bulk upload + reports) ---
router.get('/jobs/:id', asyncHandler(jobs.getJob));
router.get('/jobs/:id/download', asyncHandler(jobs.downloadJobResult));
