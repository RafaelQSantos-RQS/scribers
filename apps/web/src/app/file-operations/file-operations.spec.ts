import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { vi } from 'vitest';

import en from '../../../public/i18n/en.json';
import { ApiService } from '../api';
import { ProjectFile } from '../models/project-file';
import { FileOperations, FileRenamedEvent } from './file-operations';

describe('FileOperations', () => {
  let component: FileOperations;
  let fixture: ComponentFixture<FileOperations>;
  let api: {
    createFile: ReturnType<typeof vi.fn>;
    createFolder: ReturnType<typeof vi.fn>;
    renameFile: ReturnType<typeof vi.fn>;
    deleteFile: ReturnType<typeof vi.fn>;
    uploadFile: ReturnType<typeof vi.fn>;
  };

  const initialFiles: ProjectFile[] = [
    { name: 'main.typ', kind: 'typ', size: 20 },
    { name: 'cap2.typ', kind: 'typ', size: 12 },
  ];

  beforeEach(async () => {
    api = {
      createFile: vi.fn((_projectId: string, name: string) =>
        of({ name, kind: 'typ', size: 0 } satisfies ProjectFile),
      ),
      createFolder: vi.fn((_projectId: string, path: string) =>
        of({ name: path, kind: 'folder', size: 0 } satisfies ProjectFile),
      ),
      renameFile: vi.fn(() => of(undefined)),
      deleteFile: vi.fn(() => of(undefined)),
      uploadFile: vi.fn((_projectId: string, file: File) =>
        of({ name: file.name, kind: 'file', size: file.size } satisfies ProjectFile),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [
        FileOperations,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: ApiService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(FileOperations);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('projectId', 'p1');
    fixture.componentRef.setInput('files', initialFiles);
    await fixture.whenStable();
  });

  it('creates cap2.typ via ApiService.createFile and emits fileCreated', () => {
    fixture.componentRef.setInput('files', [{ name: 'main.typ', kind: 'typ', size: 20 }]);
    const created: ProjectFile[] = [];
    component.fileCreated.subscribe((file) => created.push(file));

    component.openCreate();
    expect(component.createVisible()).toBe(true);

    component.submitCreate('cap2.typ');

    expect(api.createFile).toHaveBeenCalledWith('p1', 'cap2.typ');
    expect(created).toEqual([{ name: 'cap2.typ', kind: 'typ', size: 0 }]);
    expect(component.createVisible()).toBe(false);
  });

  it('renames cap2.typ to capitulo2.typ with explicit reference notice', async () => {
    const renamed: FileRenamedEvent[] = [];
    component.fileRenamed.subscribe((ev) => renamed.push(ev));

    component.openRename(initialFiles[1]);
    await fixture.whenStable();

    expect(component.renameVisible()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'references to this file in other .typ files are not rewritten',
    );

    component.submitRename('capitulo2.typ');

    expect(api.renameFile).toHaveBeenCalledWith('p1', 'cap2.typ', 'capitulo2.typ');
    expect(renamed).toEqual([{ oldName: 'cap2.typ', newName: 'capitulo2.typ' }]);
    expect(component.renameVisible()).toBe(false);
  });

  it('never opens rename or delete dialogs for main.typ', () => {
    component.openRename(initialFiles[0]);
    component.openDelete(initialFiles[0]);

    expect(component.renameVisible()).toBe(false);
    expect(component.deleteVisible()).toBe(false);
  });

  it('deletes only after confirmation and keeps file on cancel', async () => {
    const deleted: string[] = [];
    component.fileDeleted.subscribe((name) => deleted.push(name));

    component.openDelete(initialFiles[1]);
    await fixture.whenStable();
    expect(component.deleteVisible()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('cap2.typ');

    component.cancelDelete();
    expect(api.deleteFile).not.toHaveBeenCalled();
    expect(deleted).toEqual([]);
    expect(component.deleteVisible()).toBe(false);

    component.openDelete(initialFiles[1]);
    component.confirmDelete();
    expect(api.deleteFile).toHaveBeenCalledWith('p1', 'cap2.typ');
    expect(deleted).toEqual(['cap2.typ']);
    expect(component.deleteVisible()).toBe(false);
  });

  it('uploads files of any extension via ApiService.uploadFile', () => {
    const uploaded: ProjectFile[] = [];
    component.fileUploaded.subscribe((file) => uploaded.push(file));

    const bibFile = new File(['@article{}'], 'refs.bib', { type: 'text/plain' });
    component.uploadSelectedFile(bibFile);
    expect(api.uploadFile).toHaveBeenCalledWith('p1', bibFile, undefined);
    expect(uploaded).toEqual([{ name: 'refs.bib', kind: 'file', size: 10 }]);

    component.openCreateFolder('chapters');
    component.submitCreateFolder('drafts');
    expect(api.createFolder).toHaveBeenCalledWith('p1', 'chapters/drafts');

    fixture.componentRef.setInput('selectedFolder', 'chapters');
    component.openCreateFolder('');
    component.submitCreateFolder('appendix');
    expect(api.createFolder).toHaveBeenCalledWith('p1', 'appendix');
  });
});
