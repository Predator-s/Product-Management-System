import { ChangeDetectionStrategy, Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Job, isJobFinished } from '../../../core/models';
import { JobService } from '../../../core/services/job.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalComponent } from '../../../shared/modal/modal';
import { IconComponent } from '../../../shared/icon/icon';

@Component({
  selector: 'app-bulk-upload-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent, IconComponent],
  templateUrl: './bulk-upload-dialog.html',
})
export class BulkUploadDialogComponent {
  private jobs = inject(JobService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  // tells the products page to reload once the upload is done
  completed = output<void>();
  dismiss = output<void>();

  file = signal<File | null>(null);
  job = signal<Job | null>(null);
  uploading = signal(false);

  onFileSelected(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  start(): void {
    const file = this.file();
    if (!file) return;

    this.uploading.set(true);
    this.jobs.bulkUpload(file).subscribe({
      next: ({ jobId }) => this.track(jobId),
      error: (err) => {
        this.uploading.set(false);
        this.toast.error(err?.error?.error ?? 'Upload failed to start');
      },
    });
  }

  private track(jobId: string): void {
    this.jobs
      .poll(jobId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((job) => {
        this.job.set(job);
        if (!isJobFinished(job)) return;

        this.uploading.set(false);
        if (job.status === 'COMPLETED') {
          this.toast.success(`Upload done: ${job.successCount} added, ${job.errorCount} failed`);
          this.completed.emit();
        } else {
          this.toast.error('Upload failed');
        }
      });
  }
}
