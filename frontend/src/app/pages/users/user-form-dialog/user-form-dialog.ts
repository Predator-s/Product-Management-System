import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { User } from '../../../core/models';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';
import { ModalComponent } from '../../../shared/modal/modal';

const MIN_PASSWORD_LENGTH = 6;

@Component({
  selector: 'app-user-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ModalComponent],
  templateUrl: './user-form-dialog.html',
})
export class UserFormDialogComponent implements OnInit {
  private users = inject(UserService);
  private toast = inject(ToastService);

  user = input<User | null>(null);
  saved = output<void>();
  dismiss = output<void>();

  readonly isEdit = computed(() => this.user() !== null);

  name = signal('');
  email = signal('');
  password = signal('');
  saving = signal(false);
  error = signal('');

  ngOnInit(): void {
    const u = this.user();
    if (u) {
      this.name.set(u.name ?? '');
      this.email.set(u.email);
    }
  }

  save(): void {
    const email = this.email().trim();
    const name = this.name().trim();
    const password = this.password();

    if (!email) {
      this.error.set('Email is required');
      return;
    }
    if (!this.isEdit() && password.length < MIN_PASSWORD_LENGTH) {
      this.error.set(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }

    this.saving.set(true);
    const current = this.user();
    const request = current
      ? this.users.update(current.id, { email, name: name || null, ...(password ? { password } : {}) })
      : this.users.create({ email, name: name || undefined, password });

    request.subscribe({
      next: () => {
        this.toast.success(current ? 'User updated' : 'User created');
        this.saved.emit();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err?.error?.error ?? 'Failed to save user');
      },
    });
  }
}
