import { inject, Service, signal, type Signal } from '@angular/core';
import { firstValueFrom, Subject } from 'rxjs';

import { ApiService } from './api';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';
export type SaveEvent = 'change' | 'success' | 'failure' | 'retry';

export interface SaveCompletion {
  projectId: string;
  fileName: string;
}

const DEBOUNCE_MS = 700;

interface PendingSave {
  projectId: string;
  fileName: string;
  content: string;
}

export function nextSaveStatus(current: SaveStatus, event: SaveEvent): SaveStatus {
  switch (event) {
    case 'change':
      return 'saving';
    case 'retry':
      return current === 'error' ? 'saving' : current;
    case 'success':
      return current === 'saving' ? 'saved' : current;
    case 'failure':
      return current === 'saving' ? 'error' : current;
  }
}

@Service()
export class SaveStateService {
  private readonly api = inject(ApiService);
  private readonly state = signal<SaveStatus>('idle');
  readonly status: Signal<SaveStatus> = this.state.asReadonly();
  private readonly savedSubject = new Subject<SaveCompletion>();
  readonly saved$ = this.savedSubject.asObservable();

  private pending: PendingSave | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private queue: Promise<unknown> = Promise.resolve();

  schedule(projectId: string, fileName: string, content: string): void {
    this.clearTimer();
    this.pending = { projectId, fileName, content };
    this.state.set(nextSaveStatus(this.state(), 'change'));
    const pending = this.pending;
    this.timer = setTimeout(() => void this.write(pending), DEBOUNCE_MS);
  }

  flush(): Promise<void> {
    this.clearTimer();
    if (!this.pending) return Promise.resolve();
    this.state.set(nextSaveStatus(this.state(), 'change'));
    return this.write(this.pending);
  }

  retry(): Promise<void> {
    if (!this.pending) return Promise.resolve();
    this.state.set(nextSaveStatus(this.state(), 'retry'));
    return this.write(this.pending);
  }

  hasPending(): boolean {
    return this.pending !== undefined;
  }

  discard(projectId: string, fileName: string): void {
    if (this.pending?.projectId === projectId && this.pending.fileName === fileName) {
      this.clearTimer();
      this.pending = undefined;
      this.state.set('idle');
    }
  }

  private write(pending: PendingSave): Promise<void> {
    // Serialize writes so an older request cannot overwrite newer content.
    const result = this.queue.then(() =>
      firstValueFrom(this.api.writeFile(pending.projectId, pending.fileName, pending.content)),
    );
    this.queue = result.catch(() => undefined);

    return result.then(
      () => {
        if (this.pending !== pending) return;
        this.pending = undefined;
        this.state.set(nextSaveStatus(this.state(), 'success'));
        this.savedSubject.next({ projectId: pending.projectId, fileName: pending.fileName });
      },
      () => {
        if (this.pending !== pending) return;
        this.state.set(nextSaveStatus(this.state(), 'failure'));
      },
    );
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
