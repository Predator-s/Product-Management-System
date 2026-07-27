import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errorHandler';
import {
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
} from '../validators/schemas';
import { generateProductUniqueId } from '../utils/uniqueId';

function serialize(product: {
  id: number;
  uniqueId: string;
  name: string;
  image: string | null;
  price: Prisma.Decimal;
  categoryId: number;
  category?: { id: number; name: string; uniqueId: string } | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: product.id,
    uniqueId: product.uniqueId,
    name: product.name,
    image: product.image,
    price: Number(product.price),
    categoryId: product.categoryId,
    category: product.category
      ? { id: product.category.id, name: product.category.name, uniqueId: product.category.uniqueId }
      : undefined,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

// GET /api/products
// returns one page of products, can sort by price and search by product or category name
export async function listProducts(req: Request, res: Response) {
  const { page, pageSize, sort, search, category } = productListQuerySchema.parse(req.query);

  const where: Prisma.ProductWhereInput = {};
  if (search) {
    where.name = { contains: search, mode: 'insensitive' };
  }
  if (category) {
    where.category = { name: { contains: category, mode: 'insensitive' } };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput = sort
    ? { price: sort }
    : { createdAt: 'desc' };

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: { select: { id: true, name: true, uniqueId: true } } },
    }),
  ]);

  res.json({
    data: items.map(serialize),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}

export async function getProduct(req: Request, res: Response) {
  const id = Number(req.params.id);
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: { select: { id: true, name: true, uniqueId: true } } },
  });
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(serialize(product));
}

function imagePathFromFile(req: Request): string | undefined {
  const file = (req as Request & { file?: Express.Multer.File }).file;
  return file ? `/uploads/images/${file.filename}` : undefined;
}

export async function createProduct(req: Request, res: Response) {
  const data = createProductSchema.parse(req.body);

  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new HttpError(400, 'categoryId does not reference an existing category');

  const product = await prisma.product.create({
    data: {
      uniqueId: await generateProductUniqueId(),
      name: data.name,
      price: new Prisma.Decimal(data.price),
      categoryId: data.categoryId,
      image: imagePathFromFile(req) ?? null,
    },
    include: { category: { select: { id: true, name: true, uniqueId: true } } },
  });
  res.status(201).json(serialize(product));
}

export async function updateProduct(req: Request, res: Response) {
  const id = Number(req.params.id);
  const data = updateProductSchema.parse(req.body);

  if (data.categoryId !== undefined) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new HttpError(400, 'categoryId does not reference an existing category');
  }

  const patch: Prisma.ProductUpdateInput = {};
  if (data.name !== undefined) patch.name = data.name;
  if (data.price !== undefined) patch.price = new Prisma.Decimal(data.price);
  if (data.categoryId !== undefined) patch.category = { connect: { id: data.categoryId } };
  const image = imagePathFromFile(req);
  if (image) patch.image = image;

  const product = await prisma.product.update({
    where: { id },
    data: patch,
    include: { category: { select: { id: true, name: true, uniqueId: true } } },
  });
  res.json(serialize(product));
}

export async function deleteProduct(req: Request, res: Response) {
  const id = Number(req.params.id);
  await prisma.product.delete({ where: { id } });
  res.status(204).send();
}
