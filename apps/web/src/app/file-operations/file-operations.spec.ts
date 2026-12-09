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
    renameFile: ReturnType<typeof vi.fn>;
    deleteFile: ReturnType<typeof vi.fn>;
    uploadImage: ReturnType<typeof vi.fn>;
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
      renameFile: vi.fn(() => of(undefined)),
      deleteFile: vi.fn(() => of(undefined)),
      uploadImage: vi.fn((_projectId: string, file: File) =>
        of({ name: file.name, kind: 'image', size: file.size } satisfies ProjectFile),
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

  it('uploads PNG/JPG/SVG images via ApiService.uploadImage and rejects unsupported types', () => {
    const uploaded: ProjectFile[] = [];
    component.imageUploaded.subscribe((file) => uploaded.push(file));

    const badFile = new File(['abc'], 'notes.txt', { type: 'text/plain' });
    component.uploadImageFile(badFile);
    expect(api.uploadImage).not.toHaveBeenCalled();
    expect(component.operationError()).toContain('PNG, JPG or SVG');

    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'figura.png', {
      type: 'image/png',
    });
    component.uploadImageFile(pngFile);

    expect(api.uploadImage).toHaveBeenCalledWith('p1', pngFile);
    expect(uploaded).toEqual([{ name: 'figura.png', kind: 'image', size: 4 }]);
  });
});
