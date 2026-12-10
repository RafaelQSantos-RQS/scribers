import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem, MessageService } from '@openng/optimus-ui/api';
import { Menu, MenuModule } from '@openng/optimus-ui/menu';
import { SplitterModule } from '@openng/optimus-ui/splitter';
import { ToastModule } from '@openng/optimus-ui/toast';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../api';
import { ContentsPanel } from '../contents-panel/contents-panel';
import { DiagnosticsPanel } from '../diagnostics-panel/diagnostics-panel';
import { Editor, EditorCursorTarget } from '../editor/editor';
import { EditorTabs } from '../editor-tabs/editor-tabs';
import { FileOperations, FileRenamedEvent } from '../file-operations/file-operations';
import { FilePanel } from '../file-panel/file-panel';
import { Diagnostic } from '../models/diagnostic';
import { PdfExportOptions, PdfStandardOption } from '../models/pdf-export-options';
import { ProjectFile } from '../models/project-file';
import { PdfExportDialog } from '../pdf-export-dialog/pdf-export-dialog';
import { PreviewPanel } from '../preview-panel/preview-panel';
import { SaveIndicator } from '../save-indicator/save-indicator';
import { SaveStateService } from '../save-state';

const MAIN_FILE = 'main.typ';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ContentsPanel,
    DiagnosticsPanel,
    Editor,
    EditorTabs,
    FileOperations,
    FilePanel,
    MenuModule,
    PdfExportDialog,
    PreviewPanel,
    RouterLink,
    SaveIndicator,
    SplitterModule,
    ToastModule,
    TranslocoDirective,
  ],
  selector: 'app-workspace',
  styleUrl: './workspace.css',
  templateUrl: './workspace.html',
})
export class Workspace {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly saveState = inject(SaveStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TranslocoService);
  private readonly messages = inject(MessageService);
  private readonly fileOps = viewChild(FileOperations);
  private readonly projectMenu = viewChild.required<Menu>('projectMenu');

  readonly projectMenuItems = computed<MenuItem[]>(() => [
    {
      label: this.transloco.translate('workspace.downloadPdf'),
      icon: 'pi pi-file-pdf',
      disabled: !this.pdfUrl(),
      command: () => this.openPdfExport(),
    },
  ]);

  readonly projectId = signal('');
  readonly projectName = signal('');
  readonly files = signal<ProjectFile[]>([]);
  readonly selectedFolder = signal<string>('');
  readonly filesLoading = signal(false);
  readonly filesError = signal<string | null>(null);
  readonly openTabs = signal<string[]>([MAIN_FILE]);
  readonly activeTab = signal(MAIN_FILE);
  readonly content = signal('');
  readonly editorError = signal<string | null>(null);
  readonly diagnostics = signal<Diagnostic[]>([]);
  readonly cursorTarget = signal<EditorCursorTarget | null>(null);
  readonly generation = signal<number | null>(null);
  readonly pages = signal(0);
  readonly compileFailed = signal(false);
  readonly compiling = signal(false);
  readonly pdfExportVisible = signal(false);
  readonly pdfStandards = signal<PdfStandardOption[]>([]);
  readonly contentsExpanded = signal(true);
  readonly diagnosticsExpanded = signal(true);
  readonly pdfUrl = computed(() => {
    const id = this.projectId();
    const generation = this.generation();
    return id && generation !== null ? this.api.pdfUrl(id, generation) : null;
  });

  private switchSeq = 0;
  private cursorSeq = 0;
  private compileSeq = 0;
  private forcedCompile = false;

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const id = params.get('id');
      if (id && id !== this.projectId()) {
        void this.loadProject(id);
      }
    });

    this.saveState.saved$.pipe(takeUntilDestroyed()).subscribe((completion) => {
      // Ctrl/⌘+S compila explicitamente ao final do flush; evita compilar duas vezes.
      if (!this.forcedCompile && completion.projectId === this.projectId()) {
        this.compileNow();
      }
    });

    this.api.pdfStandards().subscribe({
      next: (standards) => this.pdfStandards.set(standards),
      error: () => {},
    });

    this.destroyRef.onDestroy(() => {
      void this.saveState.flush();
    });
  }

  async openFile(name: string): Promise<void> {
    const entry = this.files().find((f) => f.name === name);
    if (entry && (entry.kind === 'folder' || entry.kind === 'image')) {
      return;
    }
    if (name === this.activeTab() && this.openTabs().includes(name)) {
      return;
    }
    await this.switchToTab(name, (tabs) => (tabs.includes(name) ? tabs : [...tabs, name]));
  }

  async closeTab(name: string): Promise<void> {
    const tabs = this.openTabs();
    const index = tabs.indexOf(name);
    if (index === -1) return;

    if (this.activeTab() !== name) {
      this.openTabs.set(tabs.filter((t) => t !== name));
      return;
    }

    const remaining = tabs.filter((t) => t !== name);
    if (remaining.length === 0) {
      await this.saveState.flush();
      this.openTabs.set([]);
      this.activeTab.set('');
      this.content.set('');
      this.editorError.set(null);
      return;
    }
    const fallback = remaining[Math.max(0, index - 1)];
    await this.switchToTab(fallback, (current) => current.filter((t) => t !== name));
  }

  onContentChange(value: string): void {
    this.content.set(value);
    const id = this.projectId();
    const tab = this.activeTab();
    if (id && tab) {
      this.saveState.schedule(id, tab, value);
    }
  }

  async onSaveRequested(): Promise<void> {
    const id = this.projectId();
    this.forcedCompile = true;
    try {
      await this.saveState.flush();
    } finally {
      this.forcedCompile = false;
    }
    if (id && this.projectId() === id) {
      this.compileNow();
    }
  }

  async requestRename(file: ProjectFile): Promise<void> {
    if (this.activeTab() === file.name) {
      await this.saveState.flush();
    }
    this.fileOps()?.openRename(file);
  }

  requestDelete(file: ProjectFile): void {
    this.fileOps()?.openDelete(file);
  }

  async onFileCreated(file: ProjectFile): Promise<void> {
    this.refreshFiles();
    if (file.kind === 'typ' || file.kind === 'file') {
      await this.openFile(file.name);
    }
  }

  onFileRenamed(event: FileRenamedEvent): void {
    this.refreshFiles();
    const { oldName, newName } = event;
    const oldPrefix = `${oldName}/`;
    const newPrefix = `${newName}/`;
    const remap = (path: string): string => {
      if (path === oldName) return newName;
      if (path.startsWith(oldPrefix)) return `${newPrefix}${path.slice(oldPrefix.length)}`;
      return path;
    };
    this.openTabs.update((tabs) => tabs.map(remap));
    this.activeTab.update(remap);
    this.compileNow();
  }

  async onFileDeleted(name: string): Promise<void> {
    const id = this.projectId();
    const prefix = `${name}/`;
    const isAffected = (path: string) => path === name || path.startsWith(prefix);
    const affectedTabs = this.openTabs().filter(isAffected);
    if (id) {
      for (const tab of affectedTabs) {
        this.saveState.discard(id, tab);
      }
      this.saveState.discard(id, name);
    }
    this.refreshFiles();
    if (affectedTabs.length > 0) {
      const remaining = this.openTabs().filter((t) => !isAffected(t));
      if (isAffected(this.activeTab())) {
        const fallback = remaining[remaining.length - 1] ?? MAIN_FILE;
        await this.switchToTab(fallback, () => remaining);
      } else {
        this.openTabs.set(remaining);
      }
    }
    this.compileNow();
  }

  onFileUploaded(): void {
    this.refreshFiles();
  }

  openProjectMenu(event: Event): void {
    this.projectMenu().toggle(event);
  }

  alignProjectMenu(trigger: HTMLElement): void {
    const container = this.projectMenu().containerViewChild()?.nativeElement as
      HTMLElement | undefined;
    if (!container) return;
    const btnRect = trigger.getBoundingClientRect();
    const menuRect = container.getBoundingClientRect();
    const left = Math.max(8, btnRect.right - menuRect.width);
    container.style.left = `${left}px`;
  }

  onPdfExported(options: PdfExportOptions): void {
    this.pdfExportVisible.set(false);
    void this.downloadPdf(options);
  }

  openPdfExport(): void {
    if (!this.pdfUrl()) return;
    this.pdfExportVisible.set(true);
  }

  async downloadPdf(options?: PdfExportOptions): Promise<void> {
    const base = this.pdfUrl();
    const id = this.projectId();
    const generation = this.generation();
    if (!base || !id || generation === null) return;
    const url = options ? this.api.pdfUrl(id, generation, options) : base;

    const response = await fetch(url);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      this.messages.add({
        severity: 'error',
        summary: this.transloco.translate('pdfExport.errors.title'),
        detail: this.transloco.translate('pdfExport.errors.export', {
          message: body?.error ?? response.statusText,
        }),
        life: 8000,
      });
      this.pdfExportVisible.set(true);
      return;
    }

    const objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = '';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }

  onHeadingSelected(target: { line: number; column: number }): void {
    const file = this.activeTab();
    if (!file) return;
    this.cursorTarget.set({ line: target.line, column: target.column, seq: ++this.cursorSeq });
  }

  async onDiagnosticSelected(diagnostic: Diagnostic): Promise<void> {
    const target = this.files().find((f) => f.name === diagnostic.file);
    if (!target || (target.kind !== 'typ' && target.kind !== 'file')) {
      return;
    }

    await this.openFile(diagnostic.file);
    if (this.activeTab() !== diagnostic.file || this.editorError() !== null) {
      return;
    }

    if (diagnostic.line != null && diagnostic.column != null) {
      this.cursorTarget.set({
        line: diagnostic.line,
        column: diagnostic.column,
        seq: ++this.cursorSeq,
      });
    }
  }

  private compileNow(): void {
    const id = this.projectId();
    if (!id) return;
    const seq = ++this.compileSeq;
    this.compiling.set(true);
    this.api.compile(id).subscribe({
      next: (result) => {
        // Ignore stale compile responses from earlier generations.
        if (seq !== this.compileSeq || this.projectId() !== id) return;
        this.compiling.set(false);
        this.generation.set(result.generation > 0 ? result.generation : null);
        this.pages.set(result.pages);
        this.diagnostics.set(result.diagnostics);
        this.compileFailed.set(!result.ok);
      },
      error: () => {
        if (seq !== this.compileSeq || this.projectId() !== id) return;
        this.compiling.set(false);
        this.compileFailed.set(true);
      },
    });
  }

  private refreshFiles(id = this.projectId()): void {
    if (!id) return;
    this.filesLoading.set(true);
    this.filesError.set(null);
    this.api.listFiles(id).subscribe({
      next: (files) => {
        if (this.projectId() === id) {
          this.files.set(files);
          this.filesLoading.set(false);
        }
      },
      error: () => {
        if (this.projectId() === id) {
          this.filesError.set(this.transloco.translate('workspace.errors.loadFiles'));
          this.filesLoading.set(false);
        }
      },
    });
  }

  private async loadProject(id: string): Promise<void> {
    if (this.projectId()) {
      await this.saveState.flush();
    }

    this.switchSeq++;
    this.projectId.set(id);
    this.projectName.set('');
    this.openTabs.set([MAIN_FILE]);
    this.activeTab.set(MAIN_FILE);
    this.content.set('');
    this.editorError.set(null);
    this.diagnostics.set([]);
    this.cursorTarget.set(null);
    this.generation.set(null);
    this.pages.set(0);
    this.compileFailed.set(false);
    this.compiling.set(false);
    this.pdfExportVisible.set(false);
    this.compileSeq++;

    this.api.getProject(id).subscribe({
      next: (project) => {
        if (this.projectId() === id) {
          this.projectName.set(project.name);
        }
      },
      error: () => {},
    });

    this.refreshFiles(id);
    this.compileNow();

    this.api.readFile(id, MAIN_FILE).subscribe({
      next: (text) => {
        if (this.projectId() === id && this.activeTab() === MAIN_FILE) {
          this.content.set(text);
        }
      },
      error: () => {
        if (this.projectId() === id) {
          this.editorError.set(
            this.transloco.translate('workspace.errors.openFile', { name: MAIN_FILE }),
          );
        }
      },
    });
  }

  private async switchToTab(
    target: string,
    nextTabs: (current: string[]) => string[],
  ): Promise<void> {
    const seq = ++this.switchSeq;
    await this.saveState.flush();
    if (seq !== this.switchSeq || this.saveState.status() === 'error') {
      return;
    }

    const id = this.projectId();
    try {
      const text = await firstValueFrom(this.api.readFile(id, target));
      if (seq !== this.switchSeq || this.projectId() !== id) return;
      this.editorError.set(null);
      this.openTabs.update(nextTabs);
      this.activeTab.set(target);
      this.content.set(text);
    } catch (err: unknown) {
      if (seq === this.switchSeq) {
        const status = (err as { status?: number } | null)?.status;
        const key =
          status === 400 || status === 415 || status === 422
            ? 'workspace.errors.binaryFile'
            : 'workspace.errors.openFile';
        this.editorError.set(this.transloco.translate(key, { name: target }));
      }
    }
  }
}
