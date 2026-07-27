import path from 'path';
import fs from 'fs';
import { Request, Response } from 'express';
import { JobType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { HttpError } from '../middleware/errorHandler';
import { createJob, runJob } from '../jobs/jobRunner';
import { processBulkUpload } from '../services/bulkUpload.service';
import { generateReport } from '../services/report.service';
import { reportQuerySchema } from '../validators/schemas';

// start a CSV upload and return the job id so the client can track it
export async function startBulkUpload(req: Request, res: Response) {
  const file = (req as Request & { file?: Express.Multer.File }).file;
  if (!file) throw new HttpError(422, 'CSV file is required (field name: "file")');

  const jobId = await createJob(JobType.BULK_UPLOAD);
  const filePath = file.path;
  runJob(jobId, (ctx) => processBulkUpload(ctx, filePath));

  res.status(202).json({ jobId, status: 'PENDING' });
}

// start building a report and return the job id
export async function startReport(req: Request, res: Response) {
  const filters = reportQuerySchema.parse({ ...req.body, ...req.query });
  const jobId = await createJob(JobType.REPORT);
  runJob(jobId, (ctx) => generateReport(ctx, filters));
  res.status(202).json({ jobId, status: 'PENDING' });
}

// return the current status and progress of a job
export async function getJob(req: Request, res: Response) {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job) throw new HttpError(404, 'Job not found');
  res.json({
    id: job.id,
    type: job.type,
    status: job.status,
    progress: job.progress,
    total: job.total,
    processed: job.processed,
    successCount: job.successCount,
    errorCount: job.errorCount,
    message: job.message,
    downloadUrl: job.resultPath ?? null,
    errors: job.errorsJson ? JSON.parse(job.errorsJson) : [],
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  });
}

// send the finished report file to the browser
export async function downloadJobResult(req: Request, res: Response) {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job || !job.resultPath) throw new HttpError(404, 'No downloadable result for this job');

  const fileName = path.basename(job.resultPath);
  const filePath = path.resolve(__dirname, '../../uploads/reports', fileName);
  if (!fs.existsSync(filePath)) throw new HttpError(410, 'Report file no longer available');

  res.download(filePath, fileName);
}
