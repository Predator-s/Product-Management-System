import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { JobContext } from '../jobs/jobRunner';

export interface ReportFilters {
  format: 'csv' | 'xlsx';
  search?: string;
  category?: string;
  sort?: 'asc' | 'desc';
}

const REPORTS_DIR = path.resolve(__dirname, '../../uploads/reports');
const PAGE = 1000;
const HEADERS = ['UniqueID', 'Name', 'Price', 'Category', 'CategoryUniqueID', 'CreatedAt'];

function buildWhere(filters: ReportFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};
  if (filters.search) where.name = { contains: filters.search, mode: 'insensitive' };
  if (filters.category) where.category = { name: { contains: filters.category, mode: 'insensitive' } };
  return where;
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Writes a product report file. It reads the products in small pages so it
// works fine even with a lot of rows. This runs as a background job and the
// user downloads the file once it is done.
export async function generateReport(
  ctx: JobContext,
  filters: ReportFilters,
): Promise<{ resultPath: string; message: string }> {
  await fs.promises.mkdir(REPORTS_DIR, { recursive: true });
  const where = buildWhere(filters);
  const orderBy: Prisma.ProductOrderByWithRelationInput = filters.sort
    ? { price: filters.sort }
    : { id: 'asc' };

  const total = await prisma.product.count({ where });
  await ctx.update({ total, message: `Preparing report for ${total} products...` });

  const stamp = Date.now();
  const fileName = `products-${stamp}.${filters.format}`;
  const filePath = path.join(REPORTS_DIR, fileName);

  let processed = 0;

  if (filters.format === 'csv') {
    const out = fs.createWriteStream(filePath, { encoding: 'utf8' });
    out.write('﻿'); // helps Excel open the file with the right characters
    out.write(HEADERS.join(',') + '\n');

    for (let skip = 0; skip < Math.max(total, 1); skip += PAGE) {
      const rows = await prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: PAGE,
        include: { category: { select: { name: true, uniqueId: true } } },
      });
      if (rows.length === 0) break;
      for (const p of rows) {
        out.write(
          [
            csvCell(p.uniqueId),
            csvCell(p.name),
            csvCell(Number(p.price).toFixed(2)),
            csvCell(p.category?.name ?? ''),
            csvCell(p.category?.uniqueId ?? ''),
            csvCell(p.createdAt.toISOString()),
          ].join(',') + '\n',
        );
      }
      processed += rows.length;
      await ctx.update({ processed, total, message: `Wrote ${processed}/${total} rows...` });
    }

    await new Promise<void>((resolve, reject) => {
      out.end((err?: Error | null) => (err ? reject(err) : resolve()));
    });
  } else {
    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ filename: filePath, useStyles: true });
    const sheet = workbook.addWorksheet('Products');
    sheet.columns = [
      { header: 'UniqueID', key: 'uniqueId', width: 16 },
      { header: 'Name', key: 'name', width: 32 },
      { header: 'Price', key: 'price', width: 12 },
      { header: 'Category', key: 'category', width: 24 },
      { header: 'CategoryUniqueID', key: 'categoryUniqueId', width: 18 },
      { header: 'CreatedAt', key: 'createdAt', width: 24 },
    ];
    sheet.getRow(1).font = { bold: true };

    for (let skip = 0; skip < Math.max(total, 1); skip += PAGE) {
      const rows = await prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: PAGE,
        include: { category: { select: { name: true, uniqueId: true } } },
      });
      if (rows.length === 0) break;
      for (const p of rows) {
        sheet
          .addRow({
            uniqueId: p.uniqueId,
            name: p.name,
            price: Number(p.price),
            category: p.category?.name ?? '',
            categoryUniqueId: p.category?.uniqueId ?? '',
            createdAt: p.createdAt.toISOString(),
          })
          .commit();
      }
      processed += rows.length;
      await ctx.update({ processed, total, message: `Wrote ${processed}/${total} rows...` });
    }

    await sheet.commit();
    await workbook.commit();
  }

  await ctx.update({ progress: 100, processed, total, message: `Report ready (${processed} rows).` });

  return {
    resultPath: `/uploads/reports/${fileName}`,
    message: `Report generated with ${processed} products`,
  };
}
