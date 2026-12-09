import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../public/i18n/en.json';
import { FileNameDialog } from './file-name-dialog';

describe('FileNameDialog', () => {
  let component: FileNameDialog;
  let fixture: ComponentFixture<FileNameDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        FileNameDialog,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FileNameDialog);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    await fixture.whenStable();
  });

  it('emits exact name without auto-appending .typ (including extensionless and dotfiles)', () => {
    const emitted: string[] = [];
    component.submitted.subscribe((name) => emitted.push(name));

    component.onInput('Makefile');
    component.submit();
    component.onInput('.gitignore');
    component.submit();
    component.onInput('notes.md');
    component.submit();

    expect(emitted).toEqual(['Makefile', '.gitignore', 'notes.md']);
    expect(component.localError()).toBeNull();
  });

  it('rejects main.typ and invalid path segments', () => {
    const emitted: string[] = [];
    component.submitted.subscribe((name) => emitted.push(name));

    component.onInput('main.typ');
    component.submit();
    expect(emitted).toEqual([]);
    expect(component.localError()).toContain('main.typ');

    component.onInput('a/b');
    component.submit();
    expect(emitted).toEqual([]);
    expect(component.localError()).toBeTruthy();
  });

  it('renders the rename notice when provided', async () => {
    fixture.componentRef.setInput(
      'notice',
      'Referências não são reescritas automaticamente.',
    );
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Referências não são reescritas automaticamente.');
  });
});
