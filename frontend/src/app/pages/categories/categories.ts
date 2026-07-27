import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category } from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { IconComponent } from '../../shared/icon/icon';
import { CategoryFormDialogComponent } from './category-form-dialog/category-form-dialog';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule, IconComponent, CategoryFormDialogComponent],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class CategoriesComponent implements OnInit {
  private categories = inject(CategoryService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  items = signal<Category[]>([]);
  loading = signal(false);
  search = signal('');

  editing = signal<Category | null>(null);
  showForm = signal(false);

  private searchDebounce?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.categories.list(this.search() || undefined).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => this.load(), 300);
  }

  openCreate(): void {
    this.editing.set(null);
    this.showForm.set(true);
  }

  openEdit(category: Category): void {
    this.editing.set(category);
    this.showForm.set(true);
  }

  onSaved(): void {
    this.showForm.set(false);
    this.load();
  }

  async remove(category: Category): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Delete category',
      message: `Are you sure you want to delete "${category.name}"?`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    this.categories.remove(category.id).subscribe({
      next: () => {
        this.toast.success('Category deleted');
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error ?? 'Failed to delete'),
    });
  }
}
