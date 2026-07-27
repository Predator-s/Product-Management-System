import { JobStatus, JobType } from '@prisma/client';
import { prisma } from '../config/prisma';

// Runs slow work (bulk upload, reports) in the background.
// We save the job first and hand back its id straight away, so the request
// finishes fast and never times out. The work then runs on its own and keeps
// updating the job row, and the client checks progress with GET /api/jobs/:id.
// No Redis or extra queue is needed for a single server.

export interface JobContext {
  jobId: string;
  // update how far the job has got and the row counts
  update(data: {
    processed?: number;
    total?: number;
    successCount?: number;
    errorCount?: number;
    message?: string;
    progress?: number;
  }): Promise<void>;
}

type JobWorker = (ctx: JobContext) => Promise<{ resultPath?: string; errorsJson?: string; message?: string }>;

export async function createJob(type: JobType, total = 0): Promise<string> {
  const job = await prisma.job.create({
    data: { type, total, status: JobStatus.PENDING },
  });
  return job.id;
}

export function runJob(jobId: string, worker: JobWorker): void {
  // run this later without waiting; if it fails we save the error on the job
  setImmediate(async () => {
    await prisma.job.update({
      where: { id: jobId },
      data: { status: JobStatus.PROCESSING },
    });

    const ctx: JobContext = {
      jobId,
      async update(data) {
        const patch: Record<string, unknown> = { ...data };
        // use the given progress, or work it out from processed vs total
        if (data.progress === undefined && data.processed !== undefined && data.total !== undefined && data.total > 0) {
          patch.progress = Math.min(100, Math.round((data.processed / data.total) * 100));
        }
        await prisma.job.update({ where: { id: jobId }, data: patch });
      },
    };

    try {
      const result = await worker(ctx);
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: JobStatus.COMPLETED,
          progress: 100,
          resultPath: result.resultPath,
          errorsJson: result.errorsJson,
          message: result.message,
        },
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(`[job ${jobId}] failed`, err);
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: JobStatus.FAILED,
          message: err instanceof Error ? err.message : 'Job failed',
        },
      });
    }
  });
}
