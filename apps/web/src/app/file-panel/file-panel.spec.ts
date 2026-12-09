import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../public/i18n/en.json';
import { ProjectFile } from '../models/project-file';
import { FilePanel } from './file-panel';

describe('FilePanel', () => {
  let component: FilePanel;
  let fixture: ComponentFixture<FilePanel>;

  const files: ProjectFile[] = [
    { name: 'capitulo.typ', kind: 'typ', size: 10 },
    { name: 'logo.png', kind: 'image', size: 120 },
    { name: 'main.typ', kind: 'typ', size: 24 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        FilePanel,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FilePanel);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('files', files);
    fixture.componentRef.setInput('activeFile', 'main.typ');
    await fixture.whenStable();
  });

  it('renders the flat list of files and marks the active file', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('main.typ');
    expect(host.textContent).toContain('capitulo.typ');
    expect(host.textContent).toContain('logo.png');

    const active = host.querySelector('.file-button--active');
    expect(active?.textContent).toContain('main.typ');
  });

  it('emits fileSelected for typ files and ignores image items', () => {
    const selected: string[] = [];
    component.fileSelected.subscribe((name) => selected.push(name));

    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button.file-button'),
    ) as HTMLButtonElement[];
    expect(buttons).toHaveLength(2);

    buttons[0].click();
    expect(selected).toEqual(['capitulo.typ']);
  });

  it('exposes rename and delete actions for non-main files only', () => {
    const host = fixture.nativeElement as HTMLElement;
    const renamed: ProjectFile[] = [];
    const deleted: ProjectFile[] = [];
    component.renameRequested.subscribe((f) => renamed.push(f));
    component.deleteRequested.subscribe((f) => deleted.push(f));

    expect(host.querySelector('[aria-label="Rename main.typ"]')).toBeNull();
    expect(host.querySelector('[aria-label="Delete main.typ"]')).toBeNull();

    const renameCap = host.querySelector(
      '[aria-label="Rename capitulo.typ"]',
    ) as HTMLButtonElement;
    const deleteLogo = host.querySelector('[aria-label="Delete logo.png"]') as HTMLButtonElement;
    renameCap.click();
    deleteLogo.click();

    expect(renamed).toEqual([files[0]]);
    expect(deleted).toEqual([files[1]]);
  });
});
