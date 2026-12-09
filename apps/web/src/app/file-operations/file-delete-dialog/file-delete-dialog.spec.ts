import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../public/i18n/en.json';
import { FileDeleteDialog } from './file-delete-dialog';

describe('FileDeleteDialog', () => {
  let component: FileDeleteDialog;
  let fixture: ComponentFixture<FileDeleteDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        FileDeleteDialog,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FileDeleteDialog);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('fileName', 'cap2.typ');
    await fixture.whenStable();
  });

  it('displays the target file name and emits confirmed or cancelled', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('cap2.typ');

    let confirmed = 0;
    let cancelled = 0;
    component.confirmed.subscribe(() => confirmed++);
    component.cancelled.subscribe(() => cancelled++);

    component.confirm();
    expect(confirmed).toBe(1);

    component.cancel();
    expect(cancelled).toBe(1);
    expect(component.visible()).toBe(false);
  });

  it('displays recursive deletion warning when isFolder is true', async () => {
    fixture.componentRef.setInput('fileName', 'chapters');
    fixture.componentRef.setInput('isFolder', true);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('chapters');
    expect(host.textContent).toContain('recursively');
  });
});
