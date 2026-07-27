import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { verifyPassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { HttpError } from '../middleware/errorHandler';
import { loginSchema } from '../validators/schemas';

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.password))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  const token = signToken({ userId: user.id, email: user.email });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name },
  });
}

export async function me(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!user) throw new HttpError(404, 'User not found');
  res.json(user);
}
