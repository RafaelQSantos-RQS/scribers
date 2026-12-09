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
const ALLOWED_IMAGE_RE = /\.(png|jpe?g|svg)$/i;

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
  private readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');

  readonly projectId = input<string>('');
  readonly files = input<ProjectFile[]>([]);

  readonly fileCreated = output<ProjectFile>();
  readonly fileRenamed = output<FileRenamedEvent>();
  readonly fileDeleted = output<string>();
  readonly imageUploaded = output<ProjectFile>();

  get renameNotice(): string {
    return this.transloco.translate('dialogs.renameFile.notice');
  }

  readonly createVisible = signal(false);
  readonly renameVisible = signal(false);
  readonly deleteVisible = signal(false);
  readonly renameTarget = signal<ProjectFile | null>(null);
  readonly deleteTarget = signal<ProjectFile | null>(null);

  readonly busy = signal(false);
  readonly dialogError = signal<string | null>(null);
  readonly operationError = signal<string | null>(null);

  openCreate(): void {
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

    if (this.files().some((f) => f.name === name)) {
      this.dialogError.set(this.transloco.translate('files.errors.exists', { name }));
      return;
    }

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.createFile(projectId, name).subscribe({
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

    if (this.files().some((f) => f.name === newName)) {
      this.dialogError.set(this.transloco.translate('files.errors.exists', { name: newName }));
      return;
    }

    this.busy.set(true);
    this.dialogError.set(null);
    this.api.renameFile(projectId, target.name, newName).subscribe({
      next: () => {
        this.busy.set(false);
        this.renameVisible.set(false);
        this.renameTarget.set(null);
        this.fileRenamed.emit({ oldName: target.name, newName });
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

  triggerImagePicker(): void {
    this.operationError.set(null);
    this.imageInput()?.nativeElement.click();
  }

  onImageSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    this.uploadImageFile(file);
  }

  uploadImageFile(file: File): void {
    if (!ALLOWED_IMAGE_RE.test(file.name)) {
      this.operationError.set(this.transloco.translate('files.errors.invalidImage'));
      return;
    }

    const projectId = this.projectId();
    if (!projectId) return;

    this.busy.set(true);
    this.operationError.set(null);
    this.api.uploadImage(projectId, file).subscribe({
      next: (uploaded) => {
        this.busy.set(false);
        this.imageUploaded.emit(uploaded);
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
