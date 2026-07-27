import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { Category, Product } from '../../../core/models';
import { ProductService } from '../../../core/services/product.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalComponent } from '../../../shared/modal/modal';
import { IconComponent } from '../../../shared/icon/icon';

@Component({
  selector: 'app-product-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ModalComponent, IconComponent],
  templateUrl: './product-form-dialog.html',
})
export class ProductFormDialogComponent implements OnInit {
  private products = inject(ProductService);
  private toast = inject(ToastService);

  product = input<Product | null>(null);
  categories = input<Category[]>([]);

  saved = output<void>();
  dismiss = output<void>();

  readonly serverUrl = environment.serverUrl;
  readonly isEdit = computed(() => this.product() !== null);

  name = signal('');
  price = signal<number | null>(null);
  categoryId = signal<number | null>(null);
  imageFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  existingImage = signal<string | null>(null);

  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    const p = this.product();
    if (p) {
      this.name.set(p.name);
      this.price.set(p.price);
      this.categoryId.set(p.categoryId);
      this.existingImage.set(p.image);
    }
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    if (!file) return;
    this.imageFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  save(): void {
    if (!this.name().trim() || this.price() === null || !this.categoryId()) {
      this.error.set('Name, price and category are required');
      return;
    }

    const form = new FormData();
    form.append('name', this.name().trim());
    form.append('price', String(this.price()));
    form.append('categoryId', String(this.categoryId()));
    if (this.imageFile()) form.append('image', this.imageFile()!);

    this.saving.set(true);
    const current = this.product();
    const request = current
      ? this.products.update(current.id, form)
      : this.products.create(form);

    request.subscribe({
      next: () => {
        this.toast.success(current ? 'Product updated' : 'Product created');
        this.saved.emit();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'Failed to save product');
      },
    });
  }
}
