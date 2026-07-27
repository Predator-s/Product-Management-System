import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, takeWhile, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Job, ReportRequest, isJobFinished } from '../models';

const POLL_INTERVAL_MS = 700;

// Uploads and reports run in the background; we check on them here.
@Injectable({ providedIn: 'root' })
export class JobService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  bulkUpload(file: File): Observable<{ jobId: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ jobId: string }>(`${this.base}/products/bulk-upload`, form);
  }

  startReport(request: ReportRequest): Observable<{ jobId: string }> {
    return this.http.post<{ jobId: string }>(`${this.base}/reports`, request);
  }

  get(id: string): Observable<Job> {
    return this.http.get<Job>(`${this.base}/jobs/${id}`);
  }

  // checks the job every so often and stops once it's done or has failed
  poll(id: string): Observable<Job> {
    return timer(0, POLL_INTERVAL_MS).pipe(
      switchMap(() => this.get(id)),
      takeWhile((job) => !isJobFinished(job), true),
    );
  }

  downloadUrl(job: Job): string {
    return `${environment.serverUrl}${job.downloadUrl}`;
  }
}
