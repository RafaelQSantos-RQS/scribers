import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

export interface DocumentHeading {
  level: number;
  text: string;
  line: number;
}

export function parseTypstHeadings(content: string): DocumentHeading[] {
  const headings: DocumentHeading[] = [];
  const lines = content.split(/\r?\n/);
  let inCodeFence = false;
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    if (inBlockComment) {
      if (trimmed.includes('*/')) {
        inBlockComment = false;
      }
      continue;
    }
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) {
        inBlockComment = true;
      }
      continue;
    }
    if (trimmed.startsWith('//')) continue;

    const match = /^\s*(=+)\s+(.+)$/.exec(line);
    if (!match) continue;

    const text = match[2].replace(/\s+\/\/.*$/, '').trim();
    if (!text) continue;

    headings.push({
      level: match[1].length,
      text,
      line: i + 1,
    });
  }

  return headings;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  selector: 'app-contents-panel',
  styleUrl: './contents-panel.css',
  templateUrl: './contents-panel.html',
})
export class ContentsPanel {
  readonly content = input<string>('');
  readonly fileName = input<string>('');
  readonly headingSelected = output<{ line: number; column: number }>();
  readonly expanded = signal(true);
  readonly expandedChange = output<boolean>();

  readonly headings = computed<DocumentHeading[]>(() => {
    if (!this.fileName().toLowerCase().endsWith('.typ')) {
      return [];
    }
    return parseTypstHeadings(this.content());
  });

  toggleExpanded(): void {
    const next = !this.expanded();
    this.expanded.set(next);
    this.expandedChange.emit(next);
  }

  selectHeading(heading: DocumentHeading): void {
    this.headingSelected.emit({ line: heading.line, column: 1 });
  }
}
