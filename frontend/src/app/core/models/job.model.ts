export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface JobRowError {
  row: number;
  message: string;
}

export interface Job {
  id: string;
  type: 'BULK_UPLOAD' | 'REPORT';
  status: JobStatus;
  progress: number;
  total: number;
  processed: number;
  successCount: number;
  errorCount: number;
  message: string | null;
  downloadUrl: string | null;
  errors: JobRowError[];
  createdAt: string;
  updatedAt: string;
}

export type ReportFormat = 'csv' | 'xlsx';

export interface ReportRequest {
  format: ReportFormat;
  search?: string;
  category?: string;
  sort?: 'asc' | 'desc';
}

export function isJobFinished(job: Job): boolean {
  return job.status === 'COMPLETED' || job.status === 'FAILED';
}
