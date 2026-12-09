import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { vi } from 'vitest';

import en from '../../../public/i18n/en.json';
import { ApiService } from '../api';
import { PreviewPanel } from './preview-panel';

describe('PreviewPanel', () => {
  let component: PreviewPanel;
  let fixture: ComponentFixture<PreviewPanel>;
  let previewUrl: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    previewUrl = vi.fn(
      (projectId: string, page: number, generation: number) =>
        `/api/projects/${projectId}/preview?page=${page}&generation=${generation}`,
    );

    await TestBed.configureTestingModule({
      imports: [
        PreviewPanel,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: ApiService, useValue: { previewUrl } }],
    }).compileComponents();

    fixture = TestBed.createComponent(PreviewPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with an empty state before the first compilation', () => {
    expect(component).toBeTruthy();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('img.preview__page')).toHaveLength(0);
    expect(host.textContent).toContain('No preview available.');
  });

  it('renders all pages for the given project and generation', async () => {
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('generation', 3);
    fixture.componentRef.setInput('pages', 3);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const images = Array.from(host.querySelectorAll('img.preview__page')) as HTMLImageElement[];
    expect(images).toHaveLength(3);
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      '/api/projects/proj-1/preview?page=1&generation=3',
      '/api/projects/proj-1/preview?page=2&generation=3',
      '/api/projects/proj-1/preview?page=3&generation=3',
    ]);
    expect(previewUrl).toHaveBeenCalledWith('proj-1', 1, 3);
    expect(previewUrl).toHaveBeenCalledWith('proj-1', 3, 3);

    fixture.componentRef.setInput('generation', 4);
    fixture.componentRef.setInput('pages', 2);
    await fixture.whenStable();

    const updatedImages = Array.from(
      host.querySelectorAll('img.preview__page'),
    ) as HTMLImageElement[];
    expect(updatedImages).toHaveLength(2);
    expect(updatedImages.map((img) => img.getAttribute('src'))).toEqual([
      '/api/projects/proj-1/preview?page=1&generation=4',
      '/api/projects/proj-1/preview?page=2&generation=4',
    ]);
  });

  it('defaults to fit-to-panel width (100%) and scales pages with zoom -/+ buttons', async () => {
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('generation', 1);
    fixture.componentRef.setInput('pages', 1);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const page = () => host.querySelector('img.preview__page') as HTMLImageElement;
    const zoomOutBtn = host.querySelector(
      'button[aria-label="Zoom out"]',
    ) as HTMLButtonElement;
    const zoomInBtn = host.querySelector(
      'button[aria-label="Zoom in"]',
    ) as HTMLButtonElement;
    const resetBtn = host.querySelector(
      'button[aria-label="Fit to width"]',
    ) as HTMLButtonElement;

    expect(page().style.width).toBe('100%');
    expect(resetBtn.textContent?.trim()).toBe('100%');

    zoomInBtn.click();
    await fixture.whenStable();
    expect(page().style.width).toBe('125%');
    expect(resetBtn.textContent?.trim()).toBe('125%');

    zoomOutBtn.click();
    zoomOutBtn.click();
    await fixture.whenStable();
    expect(page().style.width).toBe('75%');
    expect(resetBtn.textContent?.trim()).toBe('75%');

    resetBtn.click();
    await fixture.whenStable();
    expect(page().style.width).toBe('100%');

    for (let i = 0; i < 6; i++) {
      zoomOutBtn.click();
    }
    await fixture.whenStable();
    expect(component.zoom()).toBe(50);
    expect(zoomOutBtn.disabled).toBe(true);

    for (let i = 0; i < 10; i++) {
      zoomInBtn.click();
    }
    await fixture.whenStable();
    expect(component.zoom()).toBe(250);
    expect(zoomInBtn.disabled).toBe(true);
  });

  it('shows the stale warning banner while keeping previous pages visible', async () => {
    fixture.componentRef.setInput('projectId', 'proj-1');
    fixture.componentRef.setInput('generation', 2);
    fixture.componentRef.setInput('pages', 2);
    fixture.componentRef.setInput('stale', false);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.preview__stale')).toBeNull();

    fixture.componentRef.setInput('stale', true);
    await fixture.whenStable();

    const banner = host.querySelector('.preview__stale');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('previous compilation');

    const images = Array.from(host.querySelectorAll('img.preview__page')) as HTMLImageElement[];
    expect(images).toHaveLength(2);
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      '/api/projects/proj-1/preview?page=1&generation=2',
      '/api/projects/proj-1/preview?page=2&generation=2',
    ]);
  });
});
