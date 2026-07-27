import fs from 'fs';
import { parse } from 'csv-parse';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { JobContext } from '../jobs/jobRunner';
import { generateProductUniqueId, generateCategoryUniqueId } from '../utils/uniqueId';

interface RowError {
  row: number;
  message: string;
}

const BATCH_SIZE = 500;

// Reads the product CSV and saves rows in batches. If a category name is new,
// we create it. This runs as a background job, so the upload works even for
// big files. The file should have a header row with: name, price, category, image
export async function processBulkUpload(
  ctx: JobContext,
  filePath: string,
): Promise<{ errorsJson: string; message: string }> {
  // keep category name -> id in memory so we don't look it up for every row
  const categoryCache = new Map<string, number>();
  const existing = await prisma.category.findMany({ select: { id: true, name: true } });
  for (const c of existing) categoryCache.set(c.name.toLowerCase(), c.id);

  async function resolveCategory(name: string): Promise<number> {
    const key = name.toLowerCase();
    const cached = categoryCache.get(key);
    if (cached) return cached;
    const created = await prisma.category.create({
      data: { name, uniqueId: await generateCategoryUniqueId() },
    });
    categoryCache.set(key, created.id);
    return created.id;
  }

  const errors: RowError[] = [];
  let processed = 0;
  let success = 0;
  let batch: Prisma.ProductCreateManyInput[] = [];

  // we don't know the exact row count without reading the file twice, so we
  // base the progress bar on how much of the file we've read so far
  const totalBytes = fs.statSync(filePath).size || 1;
  const readStream = fs.createReadStream(filePath);

  const parser = readStream.pipe(
    parse({
      columns: (header: string[]) => header.map((h) => h.trim().toLowerCase()),
      skip_empty_lines: true,
      trim: true,
      bom: true,
    }),
  );

  async function flush() {
    if (batch.length === 0) return;
    const res = await prisma.product.createMany({ data: batch, skipDuplicates: true });
    success += res.count;
    batch = [];
  }

  let rowNum = 1; // header is row 1
  for await (const record of parser) {
    rowNum += 1;
    processed += 1;
    const row = record as Record<string, string>;

    try {
      const name = (row.name ?? '').trim();
      const priceRaw = (row.price ?? '').trim();
      const categoryName = (row.category ?? '').trim();
      const image = (row.image ?? '').trim() || null;

      if (!name) throw new Error('Missing product name');
      if (!categoryName) throw new Error('Missing category');
      const price = Number(priceRaw);
      if (!Number.isFinite(price) || price < 0) throw new Error(`Invalid price "${priceRaw}"`);

      const categoryId = await resolveCategory(categoryName);
      batch.push({
        uniqueId: await generateProductUniqueId(),
        name,
        price: new Prisma.Decimal(price),
        categoryId,
        image,
      });

      if (batch.length >= BATCH_SIZE) {
        await flush();
      }
    } catch (err) {
      errors.push({ row: rowNum, message: err instanceof Error ? err.message : 'Invalid row' });
    }

    if (processed % 200 === 0) {
      const progress = Math.min(99, Math.round((readStream.bytesRead / totalBytes) * 100));
      await ctx.update({
        processed,
        successCount: success,
        errorCount: errors.length,
        progress,
        message: `Processed ${processed} rows...`,
      });
    }
  }

  await flush();

  await ctx.update({
    processed,
    successCount: success,
    errorCount: errors.length,
    progress: 100,
    message: `Done. ${success} inserted, ${errors.length} failed.`,
  });

  // delete the temporary uploaded file
  fs.promises.unlink(filePath).catch(() => undefined);

  return {
    errorsJson: JSON.stringify(errors.slice(0, 1000)),
    message: `${success} products inserted, ${errors.length} rows failed`,
  };
}
