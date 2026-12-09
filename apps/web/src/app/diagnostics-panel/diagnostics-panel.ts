import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import { Diagnostic } from '../models/diagnostic';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  selector: 'app-diagnostics-panel',
  styleUrl: './diagnostics-panel.css',
  templateUrl: './diagnostics-panel.html',
})
export class DiagnosticsPanel {
  private readonly transloco = inject(TranslocoService);
  readonly diagnostics = input<Diagnostic[]>([]);
  readonly diagnosticSelected = output<Diagnostic>();

  readonly isOpen = computed(() => this.diagnostics().length > 0);
  readonly errorCount = computed(
    () => this.diagnostics().filter((d) => d.severity === 'error').length,
  );
  readonly warningCount = computed(
    () => this.diagnostics().filter((d) => d.severity === 'warning').length,
  );

  severityLabel(diagnostic: Diagnostic): string {
    if (diagnostic.severity === 'error') return this.transloco.translate('diagnostics.error');
    if (diagnostic.severity === 'warning') return this.transloco.translate('diagnostics.warning');
    return diagnostic.severity;
  }

  formatLocation(diagnostic: Diagnostic): string {
    const { file, line, column } = diagnostic;
    if (line == null || column == null) {
      return file;
    }
    return `${file}:${line}:${column}`;
  }

  selectDiagnostic(diagnostic: Diagnostic): void {
    this.diagnosticSelected.emit(diagnostic);
  }
}
