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
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton';
import { SelectModule } from '@openng/optimus-ui/select';

import {
  DEFAULT_PDF_EXPORT_OPTIONS,
  PdfExportOptions,
  PdfStandardChoice,
  PdfStandardOption,
} from '../models/pdf-export-options';

interface FormatOption {
  label: string;
  value: string;
  disabled: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonModule,
    CheckboxModule,
    DialogModule,
    FormsModule,
    InputTextModule,
    SelectButtonModule,
    SelectModule,
    TranslocoDirective,
  ],
  selector: 'app-pdf-export-dialog',
  styleUrl: './pdf-export-dialog.css',
  templateUrl: './pdf-export-dialog.html',
})
export class PdfExportDialog {
  private readonly transloco = inject(TranslocoService);

  readonly visible = model<boolean>(false);
  readonly standards = input<PdfStandardOption[]>([]);
  readonly mainFile = 'main.typ';

  readonly exported = output<PdfExportOptions>();

  readonly pages = linkedSignal(() => {
    this.visible();
    return DEFAULT_PDF_EXPORT_OPTIONS.pages;
  });
  readonly standard = linkedSignal<PdfStandardChoice>(() => {
    this.visible();
    return DEFAULT_PDF_EXPORT_OPTIONS.standard;
  });
  readonly accessible = linkedSignal(() => {
    this.visible();
    return DEFAULT_PDF_EXPORT_OPTIONS.accessible;
  });
  readonly tagged = linkedSignal(() => {
    this.visible();
    return DEFAULT_PDF_EXPORT_OPTIONS.tagged;
  });
  readonly localError = signal<string | null>(null);

  readonly format = signal<'pdf'>('pdf');
  readonly formats = computed<FormatOption[]>(() => [
    { label: this.transloco.translate('pdfExport.formats.pdf'), value: 'pdf', disabled: false },
    { label: this.transloco.translate('pdfExport.formats.png'), value: 'png', disabled: true },
    { label: this.transloco.translate('pdfExport.formats.svg'), value: 'svg', disabled: true },
    { label: this.transloco.translate('pdfExport.formats.html'), value: 'html', disabled: true },
  ]);

  readonly availableStandards = computed(() =>
    this.standards().map((option) => ({
      ...option,
      disabled: this.accessible() && option.unavailableWithUa1,
    })),
  );

  onAccessibleChange(value: boolean): void {
    this.accessible.set(value);
    if (value) {
      this.tagged.set(true);
      if (this.availableStandards().find((option) => option.value === this.standard())?.disabled) {
        this.standard.set('default');
      }
    }
    if (this.localError()) {
      this.localError.set(null);
    }
  }

  onVisibleChange(next: boolean): void {
    this.visible.set(next);
    if (!next) {
      this.localError.set(null);
    }
  }

  cancel(): void {
    this.onVisibleChange(false);
  }

  submit(): void {
    const pages = this.pages().trim();
    if (pages && !/^\d+(?:\s*-\s*\d*)?(?:\s*,\s*\d+(?:\s*-\s*\d*)?)*$/.test(pages)) {
      this.localError.set(this.transloco.translate('pdfExport.errors.pages'));
      return;
    }
    this.localError.set(null);
    this.exported.emit({
      pages,
      standard: this.standard(),
      accessible: this.accessible(),
      tagged: this.accessible() ? true : this.tagged(),
    });
  }
}
