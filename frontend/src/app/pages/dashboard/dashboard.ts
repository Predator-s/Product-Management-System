import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Category, Product } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { UserService } from '../../core/services/user.service';
import { IconComponent } from '../../shared/icon/icon';

const TOP_CATEGORIES = 5;
const RECENT_PRODUCTS = 5;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  private products = inject(ProductService);
  private categories = inject(CategoryService);
  private users = inject(UserService);

  loading = signal(true);
  productCount = signal(0);
  categoryCount = signal(0);
  userCount = signal(0);
  recent = signal<Product[]>([]);
  topCategories = signal<Category[]>([]);

  ngOnInit(): void {
    forkJoin({
      products: this.products.list({ page: 1, pageSize: RECENT_PRODUCTS }),
      categories: this.categories.list(),
      users: this.users.list(),
    }).subscribe({
      next: ({ products, categories, users }) => {
        this.productCount.set(products.pagination.total);
        this.recent.set(products.data);
        this.categoryCount.set(categories.length);
        this.topCategories.set(
          [...categories]
            .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
            .slice(0, TOP_CATEGORIES),
        );
        this.userCount.set(users.length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
