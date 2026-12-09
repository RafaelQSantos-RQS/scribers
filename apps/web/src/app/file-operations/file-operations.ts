import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from '@openng/optimus-ui/button';

import { ApiService } from '../api';
import { ProjectFile } from '../models/project-file';
import { FileDeleteDialog } from './file-delete-dialog/file-delete-dialog';
import { FileNameDialog } from './file-name-dialog/file-name-dialog';

const MAIN_FILE = 'main.typ';

export interface FileRenamedEvent {
  oldName: string;
  newName: string;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null && 'error' in err) {
    const inner = (err as { error?: unknown }).error;
    if (typeof inner === 'object' && inner !== null && 'error' in inner) {
      const message = (inner as { error?: unknown }).error;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
  }
  return fallback;
}

function basename(path: string): string {
  const idx = path.lastIndexOf('/');
  return idx === -1 ? path : path.slice(idx + 1);
}

function dirname(path: string): string {
  const idx = path.lastIndexOf('/');
  return idx === -1 ? '' : path.slice(0, idx);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, FileDeleteDialog, FileNameDialog, TranslocoDirective],
  selector: 'app-file-operations',
  styleUrl: './file-operations.css',
  templateUrl: './file-operations.html',
})
export class FileOperations {
  private readonly api = inject(ApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  readonly projectId = input<string>('');
  readonly files = input<ProjectFile[]>([]);
  readonly selectedFolder = input<string>('');

  readonly fileCreated = output<ProjectFile>();
  readonly fileRenamed = output<FileRenamedEvent>();
  readonly fileDeleted = output<string>();
  readonly fileUploaded = output<ProjectFile>();

  get renameNotice(): string {
    return this.transloco.translate('dialogs.renameFile.notice');
  }

  readonly createVisible = signal(false);
  readonly createFolderVisible = signal(false);
  readonly renameVisible = signal(false);
  readonly deleteVisible = signal(false);
  readonly targetFolder = signal<string>('');
  readonly renameTarget = signal<ProjectFile | null>(null);
  readonly deleteTarget = signal<ProjectFile | null>(null);

  readonly busy = signal(false);
  readonly dialogError = signal<string | null>(null);
  readonly operationError = signal<string | null>(null);

  renameInitialName(): string {
    const target = this.renameTarget();
    return target ? basename(target.name) : '';
  }

  openCreate(folder?: string): void {
    this.targetFolder.set(folder ?? this.selectedFolder());
    this.dialogError.set(null);
    this.operationError.set(null);
    this.createVisible.set(true);
  }

  cancelCreate(): void {
    this.createVisible.set(false);
    this.dialogError.set(null);
  }

  submitCreate(name: string): void {
    const projectId = this.projectId();
    if (!projectId) return;

    const folder = this.targetFolder();
    const fullPath = folder ? `${folder}/${name}` : name;

    if (this.files().some((f) => f.name === fullPath)) {
      this.dialogError.set(this.transloco.translate('files.errors.exists', { name: fullPath }));
      return;
    }

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.createFile(projectId, fullPath).subscribe({
      next: (created) => {
        this.busy.set(false);
        this.createVisible.set(false);
        this.fileCreated.emit(created);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.dialogError.set(
          extractErrorMessage(err, this.transloco.translate('files.errors.create')),
        );
      },
    });
  }

  openCreateFolder(folder?: string): void {
    this.targetFolder.set(folder ?? this.selectedFolder());
    this.dialogError.set(null);
    this.operationError.set(null);
    this.createFolderVisible.set(true);
  }

  cancelCreateFolder(): void {
    this.createFolderVisible.set(false);
    this.dialogError.set(null);
  }

  submitCreateFolder(name: string): void {
    const projectId = this.projectId();
    if (!projectId) return;

    const folder = this.targetFolder();
    const fullPath = folder ? `${folder}/${name}` : name;

    if (this.files().some((f) => f.name === fullPath)) {
      this.dialogError.set(this.transloco.translate('files.errors.exists', { name: fullPath }));
      return;
    }

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.createFolder(projectId, fullPath).subscribe({
      next: (created) => {
        this.busy.set(false);
        this.createFolderVisible.set(false);
        this.fileCreated.emit(created);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.dialogError.set(
          extractErrorMessage(err, this.transloco.translate('files.errors.createFolder')),
        );
      },
    });
  }

  openRename(file: ProjectFile): void {
    if (file.name === MAIN_FILE) return;
    this.renameTarget.set(file);
    this.dialogError.set(null);
    this.operationError.set(null);
    this.renameVisible.set(true);
  }

  cancelRename(): void {
    this.renameVisible.set(false);
    this.renameTarget.set(null);
    this.dialogError.set(null);
  }

  submitRename(newName: string): void {
    const projectId = this.projectId();
    const target = this.renameTarget();
    if (!projectId || !target || target.name === MAIN_FILE) return;

    const parent = dirname(target.name);
    const fullNewName = parent ? `${parent}/${newName}` : newName;

    if (this.files().some((f) => f.name === fullNewName)) {
      this.dialogError.set(this.transloco.translate('files.errors.exists', { name: fullNewName }));
      return;
    }

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.renameFile(projectId, target.name, fullNewName).subscribe({
      next: () => {
        this.busy.set(false);
        this.renameVisible.set(false);
        this.renameTarget.set(null);
        this.fileRenamed.emit({ oldName: target.name, newName: fullNewName });
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.dialogError.set(
          extractErrorMessage(err, this.transloco.translate('files.errors.rename')),
        );
      },
    });
  }

  openDelete(file: ProjectFile): void {
    if (file.name === MAIN_FILE) return;
    this.deleteTarget.set(file);
    this.dialogError.set(null);
    this.operationError.set(null);
    this.deleteVisible.set(true);
  }

  cancelDelete(): void {
    this.deleteVisible.set(false);
    this.deleteTarget.set(null);
    this.dialogError.set(null);
  }

  confirmDelete(): void {
    const projectId = this.projectId();
    const target = this.deleteTarget();
    if (!projectId || !target || target.name === MAIN_FILE) return;

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.deleteFile(projectId, target.name).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleteVisible.set(false);
        this.deleteTarget.set(null);
        this.fileDeleted.emit(target.name);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.dialogError.set(
          extractErrorMessage(err, this.transloco.translate('files.errors.delete')),
        );
      },
    });
  }

  triggerFilePicker(folder?: string): void {
    this.targetFolder.set(folder ?? this.selectedFolder());
    this.operationError.set(null);
    this.fileInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    this.uploadSelectedFile(file);
  }

  uploadSelectedFile(file: File): void {
    const projectId = this.projectId();
    if (!projectId) return;

    const folder = this.targetFolder() || undefined;
    this.busy.set(true);
    this.operationError.set(null);
    this.api.uploadFile(projectId, file, folder).subscribe({
      next: (uploaded) => {
        this.busy.set(false);
        this.fileUploaded.emit(uploaded);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.operationError.set(
          extractErrorMessage(err, this.transloco.translate('files.errors.upload')),
        );
      },
    });
  }
}
