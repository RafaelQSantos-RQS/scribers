import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, type WritableSignal } from '@angular/core';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { vi } from 'vitest';

import en from '../../../public/i18n/en.json';
import { SaveStateService, type SaveStatus } from '../save-state';
import { SaveIndicator } from './save-indicator';

describe('SaveIndicator', () => {
  let component: SaveIndicator;
  let fixture: ComponentFixture<SaveIndicator>;
  let status: WritableSignal<SaveStatus>;
  let retry: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    status = signal<SaveStatus>('idle');
    retry = vi.fn();
    await TestBed.configureTestingModule({
      imports: [
        SaveIndicator,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: SaveStateService, useValue: { status, retry } }],
    }).compileComponents();

    fixture = TestBed.createComponent(SaveIndicator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows each state and offers retry only on error', async () => {
    const host = fixture.nativeElement as HTMLElement;

    status.set('saving');
    await fixture.whenStable();
    expect(host.textContent).toContain('Saving…');
    expect(host.querySelector('button')).toBeNull();

    status.set('saved');
    await fixture.whenStable();
    expect(host.textContent).toContain('Saved');

    status.set('error');
    await fixture.whenStable();
    expect(host.textContent).toContain('Not saved');

    host.querySelector('button')?.click();
    await fixture.whenStable();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
