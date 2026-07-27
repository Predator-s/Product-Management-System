import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { hashPassword } from '../utils/password';
import { HttpError } from '../middleware/errorHandler';
import { createUserSchema, updateUserSchema } from '../validators/schemas';

const publicSelect = { id: true, email: true, name: true, createdAt: true, updatedAt: true } as const;

export async function listUsers(_req: Request, res: Response) {
  const users = await prisma.user.findMany({
    select: publicSelect,
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
}

export async function getUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  const user = await prisma.user.findUnique({ where: { id }, select: publicSelect });
  if (!user) throw new HttpError(404, 'User not found');
  res.json(user);
}

export async function createUser(req: Request, res: Response) {
  const data = createUserSchema.parse(req.body);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name ?? null,
      password: await hashPassword(data.password),
    },
    select: publicSelect,
  });
  res.status(201).json(user);
}

export async function updateUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  const data = updateUserSchema.parse(req.body);
  const patch: Record<string, unknown> = {};
  if (data.email !== undefined) patch.email = data.email;
  if (data.name !== undefined) patch.name = data.name;
  if (data.password !== undefined) patch.password = await hashPassword(data.password);

  const user = await prisma.user.update({
    where: { id },
    data: patch,
    select: publicSelect,
  });
  res.json(user);
}

export async function deleteUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (id === req.user!.userId) {
    throw new HttpError(400, 'You cannot delete your own account');
  }
  await prisma.user.delete({ where: { id } });
  res.status(204).send();
}
