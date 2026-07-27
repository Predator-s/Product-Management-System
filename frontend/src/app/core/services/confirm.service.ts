import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

// Controls the confirm popup that lives at the top of the app.
// Call ask(...) and wait for true (confirmed) or false (cancelled).
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmOptions | null>(null);
  private resolver: ((result: boolean) => void) | null = null;

  ask(options: ConfirmOptions): Promise<boolean> {
    this.request.set(options);
    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
    });
  }

  answer(result: boolean): void {
    this.request.set(null);
    this.resolver?.(result);
    this.resolver = null;
  }
}
