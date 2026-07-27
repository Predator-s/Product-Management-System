import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errorHandler';
import { createCategorySchema, updateCategorySchema } from '../validators/schemas';
import { generateCategoryUniqueId } from '../utils/uniqueId';

export async function listCategories(req: Request, res: Response) {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const categories = await prisma.category.findMany({
    where: search ? { name: { contains: search, mode: 'insensitive' } } : undefined,
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  res.json(
    categories.map((c) => ({
      id: c.id,
      uniqueId: c.uniqueId,
      name: c.name,
      productCount: c._count.products,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    })),
  );
}

export async function getCategory(req: Request, res: Response) {
  const id = Number(req.params.id);
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new HttpError(404, 'Category not found');
  res.json(category);
}

export async function createCategory(req: Request, res: Response) {
  const { name } = createCategorySchema.parse(req.body);
  const uniqueId = await generateCategoryUniqueId();
  const category = await prisma.category.create({ data: { name, uniqueId } });
  res.status(201).json(category);
}

export async function updateCategory(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { name } = updateCategorySchema.parse(req.body);
  const category = await prisma.category.update({ where: { id }, data: { name } });
  res.json(category);
}

export async function deleteCategory(req: Request, res: Response) {
  const id = Number(req.params.id);
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new HttpError(409, `Cannot delete: category has ${count} products. Reassign or delete them first.`);
  }
  await prisma.category.delete({ where: { id } });
  res.status(204).send();
}
