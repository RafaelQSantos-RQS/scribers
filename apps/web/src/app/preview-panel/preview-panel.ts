import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TooltipModule } from '@openng/optimus-ui/tooltip';

import { ApiService } from '../api';

export interface PreviewPage {
  page: number;
  url: string;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 250;
const DEFAULT_ZOOM = 100;
const ZOOM_STEP = 25;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonModule, TooltipModule, TranslocoDirective],
  selector: 'app-preview-panel',
  styleUrl: './preview-panel.css',
  templateUrl: './preview-panel.html',
})
export class PreviewPanel {
  private readonly api = inject(ApiService, { optional: true });

  readonly projectId = input<string>('');
  readonly generation = input<number | null>(null);
  readonly pages = input<number>(0);
  readonly stale = input<boolean>(false);
  readonly compiling = input<boolean>(false);
  readonly compileDisabled = input<boolean>(false);
  readonly compileRequested = output<void>();

  readonly zoom = signal<number>(DEFAULT_ZOOM);
  readonly canZoomOut = computed(() => this.zoom() > MIN_ZOOM);
  readonly canZoomIn = computed(() => this.zoom() < MAX_ZOOM);

  readonly pageItems = computed<PreviewPage[]>(() => {
    const projectId = this.projectId();
    const generation = this.generation();
    const totalPages = this.pages();

    if (!projectId || generation === null || totalPages <= 0) {
      return [];
    }

    return Array.from({ length: totalPages }, (_, index) => {
      const page = index + 1;
      const url = this.api?.previewUrl
        ? this.api.previewUrl(projectId, page, generation)
        : `/api/projects/${projectId}/preview?page=${page}&generation=${generation}`;
      return { page, url };
    });
  });

  zoomOut(): void {
    this.zoom.update((current) => Math.max(MIN_ZOOM, current - ZOOM_STEP));
  }

  zoomIn(): void {
    this.zoom.update((current) => Math.min(MAX_ZOOM, current + ZOOM_STEP));
  }

  resetZoom(): void {
    this.zoom.set(DEFAULT_ZOOM);
  }
}
