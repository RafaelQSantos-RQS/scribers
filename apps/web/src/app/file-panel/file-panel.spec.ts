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

  it('exposes rename and delete actions via popup menu for non-main files only', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const renamed: ProjectFile[] = [];
    const deleted: ProjectFile[] = [];
    component.renameRequested.subscribe((f) => renamed.push(f));
    component.deleteRequested.subscribe((f) => deleted.push(f));

    expect(host.querySelector('[aria-label="Actions for main.typ"]')).toBeNull();

    const triggerCap = host.querySelector('button[aria-label="Actions for capitulo.typ"]') as HTMLButtonElement;
    triggerCap.click();
    await fixture.whenStable();

    const renameItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('Rename'),
    ) as HTMLElement;
    renameItem.click();
    await fixture.whenStable();

    const triggerLogo = host.querySelector('button[aria-label="Actions for logo.png"]') as HTMLButtonElement;
    triggerLogo.click();
    await fixture.whenStable();

    const deleteItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('Delete'),
    ) as HTMLElement;
    deleteItem.click();
    await fixture.whenStable();

    expect(renamed).toEqual([files[0]]);
    expect(deleted).toEqual([files[1]]);

    // Right-click (contextmenu) also opens the popup menu
    const capRow = triggerCap.closest('li') as HTMLElement;
    capRow.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.body.querySelectorAll('.p-menu-item-link').length).toBeGreaterThan(0);
  });

  it('renders nested and empty folders with expand/collapse and folder actions', async () => {
    const nestedFiles: ProjectFile[] = [
      { name: 'chapters', kind: 'folder', size: 0 },
      { name: 'chapters/intro.typ', kind: 'typ', size: 10 },
      { name: 'empty-dir', kind: 'folder', size: 0 },
      { name: 'main.typ', kind: 'typ', size: 24 },
      { name: 'notes.md', kind: 'file', size: 5 },
    ];
    fixture.componentRef.setInput('files', nestedFiles);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('chapters');
    expect(host.textContent).toContain('empty-dir');
    expect(host.textContent).toContain('notes.md');
    expect(host.textContent).not.toContain('intro.typ');

    const folderActionsTrigger = host.querySelector(
      'button[aria-label="Actions for chapters"]',
    ) as HTMLButtonElement;
    const createdIn: string[] = [];
    component.createFileInFolder.subscribe((dir) => createdIn.push(dir));
    folderActionsTrigger.click();
    await fixture.whenStable();

    const newFileItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('New file'),
    ) as HTMLElement;
    newFileItem.click();
    await fixture.whenStable();
    expect(createdIn).toEqual(['chapters']);

    const chaptersBtn = Array.from(host.querySelectorAll('button.folder-button')).find((el) =>
      el.textContent?.includes('chapters'),
    ) as HTMLButtonElement;
    chaptersBtn.click();
    await fixture.whenStable();

    expect(host.textContent).toContain('intro.typ');

    const selected: string[] = [];
    component.fileSelected.subscribe((name) => selected.push(name));
    const notesBtn = Array.from(host.querySelectorAll('button.file-button')).find((el) =>
      el.textContent?.includes('notes.md'),
    ) as HTMLButtonElement;
    notesBtn.click();
    expect(selected).toEqual(['notes.md']);
  });
});
