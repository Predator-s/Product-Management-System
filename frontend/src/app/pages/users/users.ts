import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { User } from '../../core/models';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { IconComponent } from '../../shared/icon/icon';
import { UserFormDialogComponent } from './user-form-dialog/user-form-dialog';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [DatePipe, IconComponent, UserFormDialogComponent],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class UsersComponent implements OnInit {
  private users = inject(UserService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  auth = inject(AuthService);

  items = signal<User[]>([]);
  loading = signal(false);

  editing = signal<User | null>(null);
  showForm = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.users.list().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.showForm.set(true);
  }

  openEdit(user: User): void {
    this.editing.set(user);
    this.showForm.set(true);
  }

  onSaved(): void {
    this.showForm.set(false);
    this.load();
  }

  async remove(user: User): Promise<void> {
    if (user.id === this.auth.user()?.id) {
      this.toast.error('You cannot delete your own account');
      return;
    }

    const confirmed = await this.confirm.ask({
      title: 'Delete user',
      message: `Are you sure you want to delete "${user.email}"?`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    this.users.remove(user.id).subscribe({
      next: () => {
        this.toast.success('User deleted');
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error ?? 'Failed to delete'),
    });
  }
}
