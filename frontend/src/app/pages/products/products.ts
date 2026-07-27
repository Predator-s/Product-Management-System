import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { Category, Product, ProductQuery } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { IconComponent } from '../../shared/icon/icon';
import { PaginationComponent } from '../../shared/pagination/pagination';
import { ProductFormDialogComponent } from './product-form-dialog/product-form-dialog';
import { BulkUploadDialogComponent } from './bulk-upload-dialog/bulk-upload-dialog';
import { ReportDialogComponent } from './report-dialog/report-dialog';

type SortDirection = 'asc' | 'desc' | null;

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    FormsModule,
    IconComponent,
    PaginationComponent,
    ProductFormDialogComponent,
    BulkUploadDialogComponent,
    ReportDialogComponent,
  ],
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class ProductsComponent implements OnInit {
  private products = inject(ProductService);
  private categoriesApi = inject(CategoryService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  readonly serverUrl = environment.serverUrl;

  items = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  loading = signal(false);

  page = signal(1);
  pageSize = signal(10);
  total = signal(0);
  totalPages = signal(1);
  sort = signal<SortDirection>(null);
  search = signal('');
  categoryFilter = signal('');

  editing = signal<Product | null>(null);
  showForm = signal(false);
  showUpload = signal(false);
  showReport = signal(false);

  readonly reportFilters = computed<ProductQuery>(() => ({
    search: this.search() || undefined,
    category: this.categoryFilter() || undefined,
    sort: this.sort() ?? undefined,
  }));

  private searchDebounce?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.loadCategories();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.products
      .list({
        page: this.page(),
        pageSize: this.pageSize(),
        sort: this.sort() ?? undefined,
        search: this.search() || undefined,
        category: this.categoryFilter() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.data);
          this.total.set(res.pagination.total);
          this.totalPages.set(res.pagination.totalPages);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  loadCategories(): void {
    this.categoriesApi.list().subscribe((list) => this.categories.set(list));
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 350);
  }

  onCategoryFilterChange(value: string): void {
    this.categoryFilter.set(value);
    this.page.set(1);
    this.load();
  }

  toggleSort(): void {
    const next: SortDirection = this.sort() === null ? 'asc' : this.sort() === 'asc' ? 'desc' : null;
    this.sort.set(next);
    this.page.set(1);
    this.load();
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.load();
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.showForm.set(true);
  }

  openEdit(product: Product): void {
    this.editing.set(product);
    this.showForm.set(true);
  }

  onFormSaved(): void {
    this.showForm.set(false);
    this.load();
    this.loadCategories();
  }

  onUploadCompleted(): void {
    this.load();
    this.loadCategories();
  }

  async remove(product: Product): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete product',
      message: `Are you sure you want to delete "${product.name}"?`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    this.products.remove(product.id).subscribe({
      next: () => {
        this.toast.success('Product deleted');
        if (this.items().length === 1 && this.page() > 1) this.page.update((p) => p - 1);
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error ?? 'Failed to delete'),
    });
  }
}
