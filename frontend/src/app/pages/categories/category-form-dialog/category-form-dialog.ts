import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalComponent } from '../../../shared/modal/modal';

@Component({
  selector: 'app-category-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ModalComponent],
  templateUrl: './category-form-dialog.html',
})
export class CategoryFormDialogComponent implements OnInit {
  private categories = inject(CategoryService);
  private toast = inject(ToastService);

  category = input<Category | null>(null);
  saved = output<void>();
  dismiss = output<void>();

  readonly isEdit = computed(() => this.category() !== null);

  name = signal('');
  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.name.set(this.category()?.name ?? '');
  }

  save(): void {
    const name = this.name().trim();
    if (!name) {
      this.error.set('Name is required');
      return;
    }

    this.saving.set(true);
    const current = this.category();
    const request = current ? this.categories.update(current.id, name) : this.categories.create(name);

    request.subscribe({
      next: () => {
        this.toast.success(current ? 'Category updated' : 'Category created');
        this.saved.emit();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'Failed to save');
      },
    });
  }
}
