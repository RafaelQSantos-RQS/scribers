import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ApiService } from './api';
import { nextSaveStatus, SaveStateService } from './save-state';

describe('nextSaveStatus', () => {
  it('goes from saving to saved on success', () => {
    expect(nextSaveStatus('saving', 'success')).toBe('saved');
  });

  it('goes from saving to error on failure', () => {
    expect(nextSaveStatus('saving', 'failure')).toBe('error');
  });

  it('goes from error through retry to saved', () => {
    const error = nextSaveStatus('saving', 'failure');
    const retrying = nextSaveStatus(error, 'retry');

    expect(retrying).toBe('saving');
    expect(nextSaveStatus(retrying, 'success')).toBe('saved');
  });
});

describe('SaveStateService', () => {
  let writeFile: ReturnType<typeof vi.fn>;
  let service: SaveStateService;

  beforeEach(() => {
    writeFile = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [{ provide: ApiService, useValue: { writeFile } }],
    });
    service = TestBed.inject(SaveStateService);
  });

  afterEach(() => vi.useRealTimers());

  it('debounces and writes the latest content', async () => {
    vi.useFakeTimers();

    service.schedule('p1', 'main.typ', 'a');
    expect(service.status()).toBe('saving');
    service.schedule('p1', 'main.typ', 'ab');

    await vi.advanceTimersByTimeAsync(699);
    expect(writeFile).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(writeFile).toHaveBeenCalledTimes(1);
    expect(writeFile).toHaveBeenCalledWith('p1', 'main.typ', 'ab');
    expect(service.status()).toBe('saved');
  });

  it('flush cancels the timer and writes the newest content', async () => {
    service.schedule('p1', 'main.typ', 'first');
    service.schedule('p1', 'main.typ', 'latest');

    await service.flush();

    expect(writeFile).toHaveBeenCalledTimes(1);
    expect(writeFile).toHaveBeenCalledWith('p1', 'main.typ', 'latest');
    expect(service.status()).toBe('saved');
  });

  it('does nothing on flush without pending content', async () => {
    await service.flush();
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('keeps content on failure and re-sends it on retry', async () => {
    writeFile.mockReturnValueOnce(throwError(() => new Error('offline')));
    service.schedule('p1', 'main.typ', 'texto preservado');
    await service.flush();
    expect(service.status()).toBe('error');

    writeFile.mockReturnValueOnce(of(undefined));
    await service.retry();

    expect(writeFile).toHaveBeenLastCalledWith('p1', 'main.typ', 'texto preservado');
    expect(service.status()).toBe('saved');
  });
});
