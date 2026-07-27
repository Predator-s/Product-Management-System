import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

const PAGE_SIZES = [10, 20, 50];
const WINDOW = 5;

// Page number buttons and a rows-per-page picker.
@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
})
export class PaginationComponent {
  page = input.required<number>();
  pageSize = input.required<number>();
  totalPages = input.required<number>();
  total = input.required<number>();

  pageChange = output<number>();
  pageSizeChange = output<number>();

  readonly pageSizes = PAGE_SIZES;

  readonly rangeFrom = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly rangeTo = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  readonly pages = computed(() => {
    const start = Math.max(1, this.page() - 2);
    const end = Math.min(this.totalPages(), start + WINDOW - 1);
    const result: number[] = [];
    for (let i = start; i <= end; i++) result.push(i);
    return result;
  });

  goto(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.pageChange.emit(page);
  }

  changeSize(value: string): void {
    this.pageSizeChange.emit(Number(value));
  }
}
