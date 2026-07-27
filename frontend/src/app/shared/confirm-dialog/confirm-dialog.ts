import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConfirmService } from '../../core/services/confirm.service';
import { ModalComponent } from '../modal/modal';

// Sits at the top of the app and shows the popup asked for by ConfirmService.
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModalComponent],
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialogComponent {
  private confirm = inject(ConfirmService);
  readonly request = this.confirm.request;

  cancel(): void {
    this.confirm.answer(false);
  }

  accept(): void {
    this.confirm.answer(true);
  }
}
