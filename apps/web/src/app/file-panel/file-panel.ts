import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Menu, MenuModule } from '@openng/optimus-ui/menu';

import { ProjectFile, ProjectFileKind } from '../models/project-file';

export interface FileTreeNode {
  name: string;
  path: string;
  kind: ProjectFileKind;
  depth: number;
  file: ProjectFile;
  children: FileTreeNode[];
}

function buildTree(files: ProjectFile[]): FileTreeNode[] {
  const roots: FileTreeNode[] = [];
  const folderMap = new Map<string, FileTreeNode>();

  const ensureFolder = (folderPath: string): FileTreeNode => {
    const existing = folderMap.get(folderPath);
    if (existing) return existing;

    const parts = folderPath.split('/');
    const name = parts[parts.length - 1];
    const depth = parts.length - 1;
    const node: FileTreeNode = {
      name,
      path: folderPath,
      kind: 'folder',
      depth,
      file: { name: folderPath, kind: 'folder', size: 0 },
      children: [],
    };
    folderMap.set(folderPath, node);

    if (parts.length === 1) {
      roots.push(node);
    } else {
      const parentPath = parts.slice(0, -1).join('/');
      ensureFolder(parentPath).children.push(node);
    }
    return node;
  };

  for (const file of files) {
    if (file.kind === 'folder') {
      const node = ensureFolder(file.name);
      node.file = file;
      continue;
    }

    const parts = file.name.split('/');
    const name = parts[parts.length - 1];
    const depth = parts.length - 1;
    const node: FileTreeNode = {
      name,
      path: file.name,
      kind: file.kind,
      depth,
      file,
      children: [],
    };

    if (parts.length === 1) {
      roots.push(node);
    } else {
      const parentPath = parts.slice(0, -1).join('/');
      ensureFolder(parentPath).children.push(node);
    }
  }

  const sortNodes = (nodes: FileTreeNode[]): void => {
    nodes.sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children.length > 0) {
        sortNodes(node.children);
      }
    }
  };

  sortNodes(roots);
  return roots;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, MenuModule, TranslocoDirective],
  selector: 'app-file-panel',
  styleUrl: './file-panel.css',
  templateUrl: './file-panel.html',
})
export class FilePanel {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly transloco = inject(TranslocoService);
  private readonly menu = viewChild.required<Menu>('menu');

  readonly menuItems = signal<MenuItem[]>([]);
  readonly files = input<ProjectFile[]>([]);
  readonly activeFile = input<string>('');
  readonly selectedFolder = input<string>('');
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly actionsDisabled = input<boolean>(false);
  readonly fileSelected = output<string>();
  readonly folderSelected = output<string>();
  readonly renameRequested = output<ProjectFile>();
  readonly deleteRequested = output<ProjectFile>();
  readonly createFileRequested = output<void>();
  readonly createFolderRequested = output<void>();
  readonly uploadFileRequested = output<void>();
  readonly createFileInFolder = output<string>();
  readonly createFolderInFolder = output<string>();
  readonly uploadFileInFolder = output<string>();

  private readonly expandedFolders = signal<Set<string>>(new Set());

  readonly tree = computed(() => buildTree(this.files()));

  readonly visibleNodes = computed(() => {
    const expanded = this.expandedFolders();
    const result: FileTreeNode[] = [];

    const visit = (nodes: FileTreeNode[]): void => {
      for (const node of nodes) {
        result.push(node);
        if (node.kind === 'folder' && expanded.has(node.path)) {
          visit(node.children);
        }
      }
    };

    visit(this.tree());
    return result;
  });

  isExpanded(path: string): boolean {
    return this.expandedFolders().has(path);
  }

  toggleFolder(path: string): void {
    const next = new Set(this.expandedFolders());
    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
    }
    this.expandedFolders.set(next);
    this.folderSelected.emit(path);
  }

  selectFile(file: ProjectFile): void {
    if (file.kind === 'folder' || file.kind === 'image') return;
    this.fileSelected.emit(file.name);
  }

  requestRename(file: ProjectFile): void {
    if (file.name === 'main.typ') return;
    this.renameRequested.emit(file);
  }

  requestDelete(file: ProjectFile): void {
    if (file.name === 'main.typ') return;
    this.deleteRequested.emit(file);
  }

  openMenu(event: Event, node: FileTreeNode): void {
    event.preventDefault();
    event.stopPropagation();
    this.menuItems.set(this.buildMenuItems(node));
    this.cdr.detectChanges();
    this.menu().toggle(event);
  }

  private buildMenuItems(node: FileTreeNode): MenuItem[] {
    const items: MenuItem[] = [];
    if (node.kind === 'folder') {
      items.push(
        {
          label: this.transloco.translate('files.newFile'),
          icon: 'pi pi-file-plus',
          command: () => this.createFileInFolder.emit(node.path),
        },
        {
          label: this.transloco.translate('files.newFolder'),
          icon: 'pi pi-folder-plus',
          command: () => this.createFolderInFolder.emit(node.path),
        },
        {
          label: this.transloco.translate('files.uploadFile'),
          icon: 'pi pi-upload',
          command: () => this.uploadFileInFolder.emit(node.path),
        },
        { separator: true },
      );
    }
    items.push(
      {
        label: this.transloco.translate('common.rename'),
        icon: 'pi pi-pencil',
        command: () => this.requestRename(node.file),
      },
      {
        label: this.transloco.translate('common.delete'),
        icon: 'pi pi-trash',
        command: () => this.requestDelete(node.file),
      },
    );
    return items;
  }
}
