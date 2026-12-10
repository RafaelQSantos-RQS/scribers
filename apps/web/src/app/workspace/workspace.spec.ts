import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { MessageService } from '@openng/optimus-ui/api';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import en from '../../../public/i18n/en.json';
import { ApiService } from '../api';
import { Editor } from '../editor/editor';
import { FileOperations } from '../file-operations/file-operations';
import { CompileResult } from '../models/compile-result';
import { Diagnostic } from '../models/diagnostic';
import { ProjectFile } from '../models/project-file';
import { SaveStateService } from '../save-state';
import { Workspace } from './workspace';

describe('Workspace', () => {
  let harness: RouterTestingHarness;
  let filesContent: Record<string, string>;
  let currentFiles: ProjectFile[];
  let api: {
    getProject: ReturnType<typeof vi.fn>;
    listFiles: ReturnType<typeof vi.fn>;
    readFile: ReturnType<typeof vi.fn>;
    writeFile: ReturnType<typeof vi.fn>;
    createFile: ReturnType<typeof vi.fn>;
    renameFile: ReturnType<typeof vi.fn>;
    deleteFile: ReturnType<typeof vi.fn>;
    uploadFile: ReturnType<typeof vi.fn>;
    compile: ReturnType<typeof vi.fn>;
    previewUrl: ReturnType<typeof vi.fn>;
    pdfUrl: ReturnType<typeof vi.fn>;
    pdfStandards: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    if (typeof Range !== 'undefined' && !Range.prototype.getClientRects) {
      Range.prototype.getClientRects = (() => ({
        length: 0,
        item: () => null,
        [Symbol.iterator]: function* () {},
      })) as unknown as typeof Range.prototype.getClientRects;
    }

    filesContent = {
      'main.typ': '= Principal',
      'capitulo.typ': '= Capítulo 1',
    };

    currentFiles = [
      { name: 'capitulo.typ', kind: 'typ', size: 12 },
      { name: 'logo.png', kind: 'image', size: 80 },
      { name: 'main.typ', kind: 'typ', size: 14 },
    ];

    api = {
      getProject: vi.fn(() => of({ id: 'p1', name: 'Artigo', created_at: '', updated_at: '' })),
      listFiles: vi.fn(() => of([...currentFiles])),
      readFile: vi.fn((_projectId: string, name: string) => of(filesContent[name] ?? '')),
      writeFile: vi.fn((_projectId: string, name: string, content: string) => {
        filesContent[name] = content;
        return of(undefined);
      }),
      createFile: vi.fn((_projectId: string, name: string) => {
        const created: ProjectFile = { name, kind: 'typ', size: 0 };
        filesContent[name] = '';
        currentFiles = [...currentFiles, created];
        return of(created);
      }),
      renameFile: vi.fn((_projectId: string, oldName: string, newName: string) => {
        filesContent[newName] = filesContent[oldName] ?? '';
        delete filesContent[oldName];
        currentFiles = currentFiles.map((f) => (f.name === oldName ? { ...f, name: newName } : f));
        return of(undefined);
      }),
      deleteFile: vi.fn((_projectId: string, name: string) => {
        delete filesContent[name];
        currentFiles = currentFiles.filter((f) => f.name !== name);
        return of(undefined);
      }),
      uploadFile: vi.fn((_projectId: string, file: File) => {
        const uploaded: ProjectFile = { name: file.name, kind: 'image', size: file.size };
        currentFiles = [...currentFiles, uploaded];
        return of(uploaded);
      }),
      compile: vi.fn(() =>
        of<CompileResult>({ generation: 1, ok: true, pages: 1, diagnostics: [] }),
      ),
      previewUrl: vi.fn(
        (projectId: string, page: number, generation: number) =>
          `/api/projects/${projectId}/preview?page=${page}&generation=${generation}`,
      ),
      pdfUrl: vi.fn(
        (
          projectId: string,
          generation: number,
          options?: { pages: string; standard: string; accessible: boolean; tagged: boolean },
        ) => {
          const params = new URLSearchParams({ generation: String(generation) });
          if (options?.pages.trim()) params.set('pages', options.pages.trim());
          if (options && options.standard !== 'default') params.set('standard', options.standard);
          if (options?.accessible) params.set('accessible', 'true');
          if (options && !options.tagged) params.set('tagged', 'false');
          return `/api/projects/${projectId}/pdf?${params}`;
        },
      ),
      pdfStandards: vi.fn(() =>
        of([
          { value: 'default', label: 'Default (PDF 1.7)', unavailableWithUa1: false },
          { value: '2.0', label: 'PDF 2.0', unavailableWithUa1: true },
        ]),
      ),
    };

    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideRouter([{ path: 'p/:id', component: Workspace }]),
        { provide: ApiService, useValue: api },
        provideTranslocoMessageformat(),
        MessageService,
      ],
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, statusText: 'OK', blob: async () => new Blob(['pdf']) })),
    );
    URL.createObjectURL = vi.fn(() => 'blob:mock') as never;
    URL.revokeObjectURL = vi.fn() as never;

    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/p/p1', Workspace);
    await harness.fixture.whenStable();
  });

  function host(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  function fileButton(name: string): HTMLButtonElement {
    const buttons = Array.from(host().querySelectorAll('app-file-panel .file-button'));
    const match = buttons.find((el) => el.textContent?.includes(name));
    if (!match) throw new Error(`File button not found: ${name}`);
    return match as HTMLButtonElement;
  }

  function tabLabels(): string[] {
    return Array.from(host().querySelectorAll('app-editor-tabs .tab__label')).map(
      (el) => el.textContent?.trim() ?? '',
    );
  }

  function editorText(): string {
    return host().querySelector('app-editor .cm-content')?.textContent ?? '';
  }

  it('opens a project with main.typ and allows closing it', async () => {
    expect(api.listFiles).toHaveBeenCalledWith('p1');
    expect(api.readFile).toHaveBeenCalledWith('p1', 'main.typ');
    expect(tabLabels()).toEqual(['main.typ']);
    expect(editorText()).toContain('= Principal');

    const closeBtn = host().querySelector('app-editor-tabs .tab__close') as HTMLButtonElement;
    closeBtn.click();
    await harness.fixture.whenStable();

    expect(tabLabels()).toEqual([]);
    expect(host().querySelector('app-editor-tabs .tabs')).not.toBeNull();
    expect(host().textContent).toContain('Select a file to edit');
  });

  it('opens capitulo.typ in a second tab and reuses the existing tab on subsequent clicks', async () => {
    fileButton('capitulo.typ').click();
    await harness.fixture.whenStable();

    expect(tabLabels()).toEqual(['main.typ', 'capitulo.typ']);
    expect(editorText()).toContain('= Capítulo 1');

    fileButton('main.typ').click();
    await harness.fixture.whenStable();
    expect(editorText()).toContain('= Principal');

    fileButton('capitulo.typ').click();
    await harness.fixture.whenStable();
    expect(tabLabels()).toEqual(['main.typ', 'capitulo.typ']);
    expect(editorText()).toContain('= Capítulo 1');
  });

  it('flushes edited content before switching back to main.typ', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const saveState = TestBed.inject(SaveStateService);
    const flushSpy = vi.spyOn(saveState, 'flush');

    const callOrder: string[] = [];
    api.writeFile.mockImplementation((_projectId: string, name: string, content: string) => {
      callOrder.push(`write:${name}`);
      filesContent[name] = content;
      return of(undefined);
    });
    api.readFile.mockImplementation((_projectId: string, name: string) => {
      callOrder.push(`read:${name}`);
      return of(filesContent[name] ?? '');
    });

    fileButton('capitulo.typ').click();
    await harness.fixture.whenStable();
    callOrder.length = 0;

    workspace.onContentChange('= Capítulo editado');
    const mainTab = host().querySelectorAll('app-editor-tabs .tab__label')[0] as HTMLButtonElement;
    mainTab.click();
    await harness.fixture.whenStable();

    expect(flushSpy).toHaveBeenCalled();
    expect(callOrder).toEqual(['write:capitulo.typ', 'read:main.typ']);
    expect(filesContent['capitulo.typ']).toBe('= Capítulo editado');
    expect(editorText()).toContain('= Principal');
  });

  it('closes capitulo.typ tab and keeps main.typ open', async () => {
    fileButton('capitulo.typ').click();
    await harness.fixture.whenStable();
    expect(tabLabels()).toEqual(['main.typ', 'capitulo.typ']);

    const closeBtn = host().querySelector(
      'app-editor-tabs [aria-label="Close capitulo.typ"]',
    ) as HTMLButtonElement;
    closeBtn.click();
    await harness.fixture.whenStable();

    expect(tabLabels()).toEqual(['main.typ']);
    expect(editorText()).toContain('= Principal');
  });

  it('does not switch tabs and keeps edited content when flush fails', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;

    fileButton('capitulo.typ').click();
    await harness.fixture.whenStable();

    api.writeFile.mockReturnValueOnce(throwError(() => new Error('network error')));
    workspace.onContentChange('= Rascunho não salvo');

    const mainTab = host().querySelectorAll('app-editor-tabs .tab__label')[0] as HTMLButtonElement;
    mainTab.click();
    await harness.fixture.whenStable();

    expect(workspace.activeTab()).toBe('capitulo.typ');
    expect(workspace.content()).toBe('= Rascunho não salvo');
    expect(host().querySelector('app-save-indicator')?.textContent).toContain('Not saved');
  });

  it('creates cap2.typ, renames it to capitulo2.typ, uploads an image, and deletes with confirmation/cancel', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const fileOps = harness.routeDebugElement?.query(By.directive(FileOperations))
      .componentInstance as FileOperations;

    // 1. Create cap2.typ -> appears in list and opens in a tab
    fileOps.openCreate();
    fileOps.submitCreate('cap2.typ');
    await harness.fixture.whenStable();

    expect(api.createFile).toHaveBeenCalledWith('p1', 'cap2.typ');
    expect(host().querySelector('app-file-panel')?.textContent).toContain('cap2.typ');
    expect(tabLabels()).toEqual(['main.typ', 'cap2.typ']);
    expect(workspace.activeTab()).toBe('cap2.typ');

    // 2. Rename cap2.typ -> capitulo2.typ -> updates list and open tab
    const cap2MenuBtn = host().querySelector(
      'button[aria-label="Actions for cap2.typ"]',
    ) as HTMLButtonElement;
    cap2MenuBtn.click();
    await harness.fixture.whenStable();
    const renameItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('Rename'),
    ) as HTMLElement;
    renameItem.click();
    await harness.fixture.whenStable();
    expect(fileOps.renameVisible()).toBe(true);
    expect(host().textContent).toContain(
      'references to this file in other .typ files are not rewritten',
    );

    fileOps.submitRename('capitulo2.typ');
    await harness.fixture.whenStable();

    expect(api.renameFile).toHaveBeenCalledWith('p1', 'cap2.typ', 'capitulo2.typ');
    expect(host().querySelector('app-file-panel')?.textContent).toContain('capitulo2.typ');
    expect(host().querySelector('app-file-panel')?.textContent).not.toContain('cap2.typ');
    expect(tabLabels()).toEqual(['main.typ', 'capitulo2.typ']);
    expect(workspace.activeTab()).toBe('capitulo2.typ');

    // 3. Upload image -> refreshes file list
    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'diagrama.png', {
      type: 'image/png',
    });
    fileOps.uploadSelectedFile(pngFile);
    await harness.fixture.whenStable();

    expect(api.uploadFile).toHaveBeenCalledWith('p1', pngFile, undefined);
    expect(host().querySelector('app-file-panel')?.textContent).toContain('diagrama.png');

    // 4. Delete open file -> cancel keeps it; confirm deletes and closes its tab
    const openDeleteMenu = async () => {
      const menuBtn = host().querySelector(
        'button[aria-label="Actions for capitulo2.typ"]',
      ) as HTMLButtonElement;
      menuBtn.click();
      await harness.fixture.whenStable();
      const deleteItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find(
        (el) => el.textContent?.includes('Delete'),
      ) as HTMLElement;
      deleteItem.click();
      await harness.fixture.whenStable();
    };
    await openDeleteMenu();
    expect(fileOps.deleteVisible()).toBe(true);
    expect(host().textContent).toContain('capitulo2.typ');

    fileOps.cancelDelete();
    await harness.fixture.whenStable();
    expect(api.deleteFile).not.toHaveBeenCalled();
    expect(tabLabels()).toEqual(['main.typ', 'capitulo2.typ']);

    await openDeleteMenu();
    fileOps.confirmDelete();
    await harness.fixture.whenStable();

    expect(api.deleteFile).toHaveBeenCalledWith('p1', 'capitulo2.typ');
    expect(host().querySelector('app-file-panel')?.textContent).not.toContain('capitulo2.typ');
    expect(tabLabels()).toEqual(['main.typ']);
    expect(workspace.activeTab()).toBe('main.typ');
  });

  it('opens diagnostics panel when diagnostics exist, navigates to file and line/column on click, and closes when cleared', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const editor = harness.routeDebugElement?.query(By.directive(Editor))
      .componentInstance as Editor;
    const saveState = TestBed.inject(SaveStateService);
    const flushSpy = vi.spyOn(saveState, 'flush');

    filesContent['capitulo.typ'] = '= Capítulo 1\nLinha dois\nLinha três erro';

    expect(host().querySelector('app-diagnostics-panel .diagnostics')).toBeNull();

    const diagnostics: Diagnostic[] = [
      {
        severity: 'error',
        file: 'capitulo.typ',
        line: 3,
        column: 7,
        message: 'unexpected token',
      },
      {
        severity: 'warning',
        file: 'main.typ',
        line: 1,
        column: 3,
        message: 'heading warning',
      },
    ];
    workspace.diagnostics.set(diagnostics);
    await harness.fixture.whenStable();

    expect(host().querySelector('app-diagnostics-panel .diagnostics')).not.toBeNull();

    workspace.onContentChange('= Principal editado');
    const items = host().querySelectorAll('app-diagnostics-panel .diagnostic');
    (items[0] as HTMLButtonElement).click();
    await harness.fixture.whenStable();

    expect(flushSpy).toHaveBeenCalled();
    expect(workspace.activeTab()).toBe('capitulo.typ');
    expect(tabLabels()).toEqual(['main.typ', 'capitulo.typ']);
    expect(editor.cursorPosition()).toEqual({ line: 3, column: 7 });

    workspace.diagnostics.set([]);
    await harness.fixture.whenStable();
    expect(host().querySelector('app-diagnostics-panel .diagnostics')).toBeNull();
  });

  it('compiles after the autosave and updates preview, diagnostics and PDF link', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const saveState = TestBed.inject(SaveStateService);
    api.compile.mockReturnValue(
      of<CompileResult>({
        generation: 2,
        ok: true,
        pages: 2,
        diagnostics: [],
      }),
    );

    workspace.onContentChange('= Olá, Typst');
    await saveState.flush();
    await harness.fixture.whenStable();

    expect(api.writeFile).toHaveBeenCalledWith('p1', 'main.typ', '= Olá, Typst');
    expect(api.compile).toHaveBeenCalledWith('p1');
    expect(workspace.generation()).toBe(2);
    expect(workspace.pdfUrl()).toBe('/api/projects/p1/pdf?generation=2');
    expect(host().querySelectorAll('app-preview-panel .preview__page').length).toBe(2);
    const titleBtn = host().querySelector('.workspace__title-btn') as HTMLButtonElement;
    titleBtn.click();
    await harness.fixture.whenStable();
    const pdfMenuItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('Export as PDF'),
    );
    expect(pdfMenuItem).toBeTruthy();
  });

  it('opens the export dialog from the project menu', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const titleBtn = host().querySelector('.workspace__title-btn') as HTMLButtonElement;
    titleBtn.click();
    await harness.fixture.whenStable();
    const pdfMenuItem = Array.from(document.body.querySelectorAll('.p-menu-item-link')).find((el) =>
      el.textContent?.includes('Export as PDF'),
    ) as HTMLElement;

    pdfMenuItem.click();
    await harness.fixture.whenStable();

    expect(workspace.pdfExportVisible()).toBe(true);
  });

  it('downloads the PDF using the chosen export options', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const options = {
      pages: '1-2',
      standard: '2.0' as const,
      accessible: false,
      tagged: false,
    };

    await workspace.downloadPdf(options);

    expect(api.pdfUrl).toHaveBeenLastCalledWith('p1', 1, options);
    expect(fetch).toHaveBeenCalledWith(
      '/api/projects/p1/pdf?generation=1&pages=1-2&standard=2.0&tagged=false',
    );
  });

  it('reopens the dialog and toasts the server error when export fails', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const messages = TestBed.inject(MessageService);
    const add = vi.spyOn(messages, 'add');
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      statusText: 'Bad Request',
      json: async () => ({ error: 'missing document language' }),
    } as Response);

    await workspace.downloadPdf({ pages: '', standard: 'default', accessible: true, tagged: true });

    expect(workspace.pdfExportVisible()).toBe(true);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        detail: expect.stringContaining('missing document language'),
      }),
    );
  });

  it('saves and compiles exactly once per Ctrl/⌘+S', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;

    workspace.onContentChange('= Salvo agora');
    await workspace.onSaveRequested();
    await harness.fixture.whenStable();

    expect(api.writeFile).toHaveBeenCalledWith('p1', 'main.typ', '= Salvo agora');
    expect(api.compile).toHaveBeenCalledTimes(2);
  });

  it('compiles when the Compilar button is clicked and shows progress while in flight', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const responses = new Subject<CompileResult>();
    api.compile.mockReturnValue(responses.asObservable());

    workspace.onContentChange('= Do botão');
    const button = host().querySelector('.workspace__compile button') as HTMLButtonElement;
    button.click();
    await harness.fixture.whenStable();

    expect(api.writeFile).toHaveBeenCalledWith('p1', 'main.typ', '= Do botão');
    expect(api.compile).toHaveBeenCalledTimes(2);
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Compiling…');
    expect(button.querySelector('.pi-spin')).not.toBeNull();

    responses.next({ generation: 3, ok: true, pages: 1, diagnostics: [] });
    await harness.fixture.whenStable();

    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Compile');
    expect(workspace.generation()).toBe(3);
  });

  it('ignores a stale compile response that arrives after a newer one', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const saveState = TestBed.inject(SaveStateService);
    const responses = [new Subject<CompileResult>(), new Subject<CompileResult>()];
    let call = 0;
    api.compile.mockImplementation(() => responses[call++].asObservable());

    workspace.onContentChange('= Primeira');
    await saveState.flush();
    workspace.onContentChange('= Segunda');
    await saveState.flush();
    expect(api.compile).toHaveBeenCalledTimes(3);

    responses[1].next({ generation: 2, ok: true, pages: 1, diagnostics: [] });
    responses[0].next({
      generation: 1,
      ok: true,
      pages: 5,
      diagnostics: [{ severity: 'error', file: 'main.typ', line: 1, column: 1, message: 'antiga' }],
    });
    await harness.fixture.whenStable();

    expect(workspace.generation()).toBe(2);
    expect(workspace.pages()).toBe(1);
    expect(workspace.diagnostics()).toEqual([]);
  });

  it('keeps the last good generation and flags stale preview when compilation fails', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const saveState = TestBed.inject(SaveStateService);
    const diagnostics: Diagnostic[] = [
      { severity: 'error', file: 'main.typ', line: 1, column: 1, message: 'erro' },
    ];

    workspace.onContentChange('= Válido');
    await saveState.flush();

    api.compile.mockReturnValue(
      of<CompileResult>({ generation: 1, ok: false, pages: 1, diagnostics }),
    );
    workspace.onContentChange('= Inválido');
    await saveState.flush();
    await harness.fixture.whenStable();

    expect(workspace.generation()).toBe(1);
    expect(workspace.diagnostics()).toEqual(diagnostics);
    expect(workspace.compileFailed()).toBe(true);
    expect(host().querySelector('app-preview-panel .preview__stale')).not.toBeNull();
    expect(workspace.pdfUrl()).toBe('/api/projects/p1/pdf?generation=1');
  });

  it('ignores diagnostic clicks targeting non-editable or missing files', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    const saveState = TestBed.inject(SaveStateService);
    const flushSpy = vi.spyOn(saveState, 'flush');

    workspace.diagnostics.set([
      {
        severity: 'error',
        file: 'logo.png',
        line: 1,
        column: 1,
        message: 'binary file',
      },
      {
        severity: 'error',
        file: 'ausente.typ',
        line: 1,
        column: 1,
        message: 'missing file',
      },
    ]);
    await harness.fixture.whenStable();

    const items = host().querySelectorAll('app-diagnostics-panel .diagnostic');
    (items[0] as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    (items[1] as HTMLButtonElement).click();
    await harness.fixture.whenStable();

    expect(flushSpy).not.toHaveBeenCalled();
    expect(workspace.activeTab()).toBe('main.typ');
    expect(tabLabels()).toEqual(['main.typ']);
  });

  it('opens UTF-8 non-.typ files, blocks folder/image, and shows friendly error for binary files', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    workspace.files.set([
      { name: 'main.typ', kind: 'typ', size: 10 },
      { name: 'chapters', kind: 'folder', size: 0 },
      { name: 'logo.png', kind: 'image', size: 100 },
      { name: 'refs.bib', kind: 'file', size: 20 },
      { name: 'data.bin', kind: 'file', size: 30 },
    ]);

    await workspace.openFile('chapters');
    await workspace.openFile('logo.png');
    expect(workspace.openTabs()).toEqual(['main.typ']);

    api.readFile.mockImplementation((_projectId: string, name: string) => {
      if (name === 'refs.bib') return of('@article{a,}');
      if (name === 'data.bin') return throwError(() => ({ status: 415 }));
      return of('');
    });

    await workspace.openFile('refs.bib');
    expect(workspace.activeTab()).toBe('refs.bib');
    expect(workspace.content()).toBe('@article{a,}');

    await workspace.openFile('data.bin');
    expect(workspace.editorError()).toContain('data.bin');
    expect(workspace.editorError()).toContain('binary or non-UTF-8');
  });

  it('remaps tabs on folder rename and closes all tabs under a deleted folder', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    workspace.openTabs.set(['main.typ', 'chapters/intro.typ', 'chapters/sec/part.typ']);
    workspace.activeTab.set('chapters/intro.typ');

    workspace.onFileRenamed({ oldName: 'chapters', newName: 'sections' });

    expect(workspace.openTabs()).toEqual([
      'main.typ',
      'sections/intro.typ',
      'sections/sec/part.typ',
    ]);
    expect(workspace.activeTab()).toBe('sections/intro.typ');

    await workspace.onFileDeleted('sections');

    expect(workspace.openTabs()).toEqual(['main.typ']);
    expect(workspace.activeTab()).toBe('main.typ');
  });

  it('opens subfolder file and sets cursor target when clicking a diagnostic', async () => {
    const workspace = harness.routeDebugElement?.componentInstance as Workspace;
    workspace.files.set([
      { name: 'main.typ', kind: 'typ', size: 10 },
      { name: 'chapters/intro.typ', kind: 'typ', size: 25 },
    ]);
    api.readFile.mockReturnValueOnce(of('line1\nline2\nline3'));
    workspace.diagnostics.set([
      {
        severity: 'error',
        file: 'chapters/intro.typ',
        line: 3,
        column: 5,
        message: 'syntax error',
      },
    ]);
    await harness.fixture.whenStable();

    const item = host().querySelector('app-diagnostics-panel .diagnostic') as HTMLButtonElement;
    item.click();
    await harness.fixture.whenStable();

    expect(workspace.activeTab()).toBe('chapters/intro.typ');
    expect(workspace.cursorTarget()).toEqual(expect.objectContaining({ line: 3, column: 5 }));
  });

  it('renders p-splitter with 3 panels and nested vertical sidebar splitter', async () => {
    const splitter = host().querySelector('p-splitter.workspace__splitter');
    expect(splitter).not.toBeNull();
    expect(splitter?.querySelectorAll(':scope > .p-splitterpanel').length).toBe(3);
    expect(splitter?.querySelectorAll(':scope > .p-splitter-gutter').length).toBe(2);

    const sidebarSplitter = splitter?.querySelector('p-splitter.workspace__sidebar-splitter');
    expect(sidebarSplitter).not.toBeNull();
    expect(sidebarSplitter?.querySelectorAll(':scope > .p-splitterpanel').length).toBe(2);
    expect(sidebarSplitter?.querySelector('app-file-panel')).not.toBeNull();
    expect(sidebarSplitter?.querySelector('app-contents-panel')).not.toBeNull();

    expect(splitter?.querySelector('.workspace__editor')).not.toBeNull();
    expect(splitter?.querySelector('app-preview-panel')).not.toBeNull();

    const contentsHeader = sidebarSplitter?.querySelector(
      'button.contents__header',
    ) as HTMLButtonElement;
    contentsHeader.click();
    await harness.fixture.whenStable();
    expect(sidebarSplitter?.classList.contains('workspace__sidebar-splitter--collapsed')).toBe(
      true,
    );

    contentsHeader.click();
    await harness.fixture.whenStable();
    expect(sidebarSplitter?.classList.contains('workspace__sidebar-splitter--collapsed')).toBe(
      false,
    );
  });
});
