import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../public/i18n/en.json';
import { ContentsPanel, parseTypstHeadings } from './contents-panel';

describe('ContentsPanel', () => {
  let component: ContentsPanel;
  let fixture: ComponentFixture<ContentsPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ContentsPanel,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentsPanel);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('fileName', 'main.typ');
  });

  it('parses Typst headings while ignoring comments and code blocks', () => {
    const source = [
      '= Introduction',
      '// = Commented heading',
      '```typst',
      '= Heading inside code',
      '```',
      '== Background // trailing comment',
      '=== Details',
    ].join('\n');

    expect(parseTypstHeadings(source)).toEqual([
      { level: 1, text: 'Introduction', line: 1 },
      { level: 2, text: 'Background', line: 6 },
      { level: 3, text: 'Details', line: 7 },
    ]);
  });

  it('renders headings for .typ files and emits line/column on click', async () => {
    fixture.componentRef.setInput('content', '= Chapter 1\nBody\n== Section 1.1');
    await fixture.whenStable();

    const selected: { line: number; column: number }[] = [];
    component.headingSelected.subscribe((pos) => selected.push(pos));

    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button.contents__button'),
    ) as HTMLButtonElement[];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Chapter 1', 'Section 1.1']);

    buttons[1].click();
    expect(selected).toEqual([{ line: 3, column: 1 }]);

    const header = (fixture.nativeElement as HTMLElement).querySelector(
      'button.contents__header',
    ) as HTMLButtonElement;
    header.click();
    await fixture.whenStable();
    expect(header.getAttribute('aria-expanded')).toBe('false');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('button.contents__button')).toHaveLength(0);
  });

  it('shows empty state for non-.typ files', async () => {
    fixture.componentRef.setInput('fileName', 'notes.md');
    fixture.componentRef.setInput('content', '= Not Typst');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('button.contents__button')).toHaveLength(0);
    expect(host.textContent).toContain('No headings.');
  });
});
