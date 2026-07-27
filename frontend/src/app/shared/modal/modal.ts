import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon';

// A shared popup box. Whatever you put inside shows in the body, and anything
// marked with "modalFooter" goes in the footer. Example:
//   <app-modal title="Edit" (dismiss)="close()">
//     ...body...
//     <div modalFooter> ...buttons... </div>
//   </app-modal>
@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="modal-backdrop" (click)="dismiss.emit()">
      <div class="modal" [style.max-width.px]="maxWidth()" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <h3>{{ title() }}</h3>
          <button class="btn btn-ghost btn-icon" (click)="dismiss.emit()" aria-label="Close">
            <app-icon name="close" [size]="18" />
          </button>
        </div>
        <div class="modal-body">
          <ng-content />
        </div>
        <div class="modal-foot">
          <ng-content select="[modalFooter]" />
        </div>
      </div>
    </div>
  `,
})
export class ModalComponent {
  title = input('');
  maxWidth = input(520);
  dismiss = output<void>();
}
