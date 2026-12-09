import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputTextModule } from '@openng/optimus-ui/inputtext';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, DialogModule, FormsModule, InputTextModule, TranslocoDirective],
  selector: 'app-file-name-dialog',
  styleUrl: './file-name-dialog.css',
  templateUrl: './file-name-dialog.html',
})
export class FileNameDialog {
  private readonly transloco = inject(TranslocoService);
  readonly visible = model<boolean>(false);
  readonly header = input<string>('File');
  readonly label = input<string>('File name');
  readonly confirmLabel = input<string>('Confirm');
  readonly placeholder = input<string>('cap2.typ');
  readonly initialName = input<string>('');
  readonly notice = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly busy = input<boolean>(false);
  readonly forbiddenName = input<string>('main.typ');
  readonly disallowedSameAs = input<string | null>(null);

  readonly submitted = output<string>();
  readonly cancelled = output<void>();

  readonly name = linkedSignal(() => {
    this.visible();
    return this.initialName();
  });
  readonly localError = signal<string | null>(null);
  readonly activeError = computed(() => this.localError() ?? this.error());

  onInput(value: string): void {
    this.name.set(value);
    if (this.localError()) {
      this.localError.set(null);
    }
  }

  onVisibleChange(next: boolean): void {
    this.visible.set(next);
    if (!next) {
      this.localError.set(null);
      this.cancelled.emit();
    }
  }

  cancel(): void {
    this.onVisibleChange(false);
  }

  submit(): void {
    const result = this.validateAndNormalize(this.name());
    if (result.error) {
      this.localError.set(result.error);
      return;
    }
    this.localError.set(null);
    if (result.value) {
      this.submitted.emit(result.value);
    }
  }

  private validateAndNormalize(raw: string): { value?: string; error?: string } {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { error: this.transloco.translate('dialogs.fileName.errors.empty') };
    }
    if (
      trimmed === '.' ||
      trimmed === '..' ||
      trimmed.includes('..') ||
      /[\\/\0]/.test(trimmed)
    ) {
      return { error: this.transloco.translate('dialogs.fileName.errors.invalid') };
    }

    if (trimmed === this.forbiddenName()) {
      return {
        error: this.transloco.translate('dialogs.fileName.errors.forbidden', {
          name: this.forbiddenName(),
        }),
      };
    }
    if (this.disallowedSameAs() && trimmed === this.disallowedSameAs()) {
      return { error: this.transloco.translate('dialogs.fileName.errors.sameAs') };
    }
    return { value: trimmed };
  }
}
