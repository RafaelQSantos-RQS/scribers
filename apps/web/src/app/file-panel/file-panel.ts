import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { ProjectFile } from '../models/project-file';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  selector: 'app-file-panel',
  styleUrl: './file-panel.css',
  templateUrl: './file-panel.html',
})
export class FilePanel {
  readonly files = input<ProjectFile[]>([]);
  readonly activeFile = input<string>('');
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly fileSelected = output<string>();
  readonly renameRequested = output<ProjectFile>();
  readonly deleteRequested = output<ProjectFile>();

  selectFile(file: ProjectFile): void {
    if (file.kind !== 'typ') return;
    this.fileSelected.emit(file.name);
  }

  requestRename(file: ProjectFile): void {
    if (file.name === 'main.typ') return;
    this.renameRequested.emit(file);
  }

  requestDelete(file: ProjectFile): void {
    if (file.name === 'main.typ') return;
    this.deleteRequested.emit(file);
  }
}
