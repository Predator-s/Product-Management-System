import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/icon/icon';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class ShellComponent {
  auth = inject(AuthService);
  sidebarOpen = signal(false);

  nav = [
    { path: '/dashboard', label: 'Dashboard', icon: 'grid' },
    { path: '/products', label: 'Products', icon: 'package' },
    { path: '/categories', label: 'Categories', icon: 'tag' },
    { path: '/users', label: 'Users', icon: 'users' },
  ];

  toggle() {
    this.sidebarOpen.update((v) => !v);
  }
  close() {
    this.sidebarOpen.set(false);
  }
}
