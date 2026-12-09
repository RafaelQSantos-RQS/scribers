import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, DialogModule, TranslocoDirective],
  selector: 'app-file-delete-dialog',
  styleUrl: './file-delete-dialog.css',
  templateUrl: './file-delete-dialog.html',
})
export class FileDeleteDialog {
  readonly visible = model<boolean>(false);
  readonly fileName = input<string>('');
  readonly isFolder = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly busy = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onVisibleChange(next: boolean): void {
    this.visible.set(next);
    if (!next) {
      this.cancelled.emit();
    }
  }

  cancel(): void {
    this.onVisibleChange(false);
  }

  confirm(): void {
    this.confirmed.emit();
  }
}
