import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Job, ProductQuery, ReportFormat, isJobFinished } from '../../../core/models';
import { JobService } from '../../../core/services/job.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalComponent } from '../../../shared/modal/modal';
import { IconComponent } from '../../../shared/icon/icon';

@Component({
  selector: 'app-report-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent, IconComponent],
  templateUrl: './report-dialog.html',
})
export class ReportDialogComponent {
  private jobs = inject(JobService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  // the filters shown on the list, used for the report when the checkbox is on
  filters = input<ProductQuery>({});
  dismiss = output<void>();

  format = signal<ReportFormat>('xlsx');
  useFilters = signal(true);
  job = signal<Job | null>(null);
  generating = signal(false);

  start(): void {
    const { search, category, sort } = this.filters();
    this.generating.set(true);
    this.jobs
      .startReport({
        format: this.format(),
        ...(this.useFilters() ? { search, category, sort } : {}),
      })
      .subscribe({
        next: ({ jobId }) => this.track(jobId),
        error: (err) => {
          this.generating.set(false);
          this.toast.error(err?.error?.error ?? 'Report failed to start');
        },
      });
  }

  downloadUrl(job: Job): string {
    return this.jobs.downloadUrl(job);
  }

  private track(jobId: string): void {
    this.jobs
      .poll(jobId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((job) => {
        this.job.set(job);
        if (!isJobFinished(job)) return;

        this.generating.set(false);
        if (job.status === 'COMPLETED') this.toast.success('Report ready to download');
        else this.toast.error('Report generation failed');
      });
  }
}
