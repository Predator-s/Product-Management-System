import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code(prefix: string, len = 8): string {
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `${prefix}-${out}`;
}

async function main() {
  // Admin user
  const email = 'admin@pms.dev';
  const password = await bcrypt.hash('Admin@123', 10);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, password, name: 'Admin' },
  });
  console.log(`Seeded user: ${email} / Admin@123`);

  // Categories
  const categoryNames = ['Electronics', 'Books', 'Home & Kitchen', 'Toys', 'Apparel'];
  const categories: Record<string, number> = {};
  for (const name of categoryNames) {
    const cat = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name, uniqueId: code('CAT') },
    });
    categories[name] = cat.id;
  }
  console.log(`Seeded ${categoryNames.length} categories`);

  // Sample products (only if none exist yet)
  const existing = await prisma.product.count();
  if (existing === 0) {
    const samples: Array<{ name: string; price: number; category: string }> = [
      { name: 'Wireless Mouse', price: 799.0, category: 'Electronics' },
      { name: 'Mechanical Keyboard', price: 3499.5, category: 'Electronics' },
      { name: 'Noise Cancelling Headphones', price: 8999.0, category: 'Electronics' },
      { name: 'The Pragmatic Programmer', price: 1299.0, category: 'Books' },
      { name: 'Clean Code', price: 999.0, category: 'Books' },
      { name: 'Ceramic Coffee Mug', price: 349.0, category: 'Home & Kitchen' },
      { name: 'Non-stick Frying Pan', price: 1499.0, category: 'Home & Kitchen' },
      { name: 'Building Blocks Set', price: 1999.0, category: 'Toys' },
      { name: 'Remote Control Car', price: 2599.0, category: 'Toys' },
      { name: 'Cotton T-Shirt', price: 599.0, category: 'Apparel' },
      { name: 'Denim Jacket', price: 2999.0, category: 'Apparel' },
      { name: 'Running Shoes', price: 3999.0, category: 'Apparel' },
    ];
    await prisma.product.createMany({
      data: samples.map((s) => ({
        uniqueId: code('PRD'),
        name: s.name,
        price: new Prisma.Decimal(s.price),
        categoryId: categories[s.category],
      })),
    });
    console.log(`Seeded ${samples.length} products`);
  } else {
    console.log(`Products already present (${existing}) — skipping product seed`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
