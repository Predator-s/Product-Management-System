import { prisma } from '../config/prisma';

// left out 0, O, 1 and I so the codes are easy to read
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

// make a category id like CAT-8F3K2A9Q, retrying if it already exists
export async function generateCategoryUniqueId(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `CAT-${randomCode(8)}`;
    const exists = await prisma.category.findUnique({ where: { uniqueId: candidate } });
    if (!exists) return candidate;
  }
  throw new Error('Could not generate a unique category id');
}

// make a product id like PRD-2B7X4M1Z, retrying if it already exists
export async function generateProductUniqueId(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `PRD-${randomCode(8)}`;
    const exists = await prisma.product.findUnique({ where: { uniqueId: candidate } });
    if (!exists) return candidate;
  }
  throw new Error('Could not generate a unique product id');
}
