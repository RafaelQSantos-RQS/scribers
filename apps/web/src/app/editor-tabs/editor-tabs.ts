import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  selector: 'app-editor-tabs',
  styleUrl: './editor-tabs.css',
  templateUrl: './editor-tabs.html',
})
export class EditorTabs {
  readonly tabs = input<string[]>(['main.typ']);
  readonly activeTab = input<string>('main.typ');
  readonly tabSelected = output<string>();
  readonly tabClosed = output<string>();

  selectTab(name: string): void {
    this.tabSelected.emit(name);
  }

  closeTab(name: string): void {
    if (name === 'main.typ') return;
    this.tabClosed.emit(name);
  }

  baseName(path: string): string {
    const idx = path.lastIndexOf('/');
    return idx >= 0 ? path.slice(idx + 1) : path;
  }
}
