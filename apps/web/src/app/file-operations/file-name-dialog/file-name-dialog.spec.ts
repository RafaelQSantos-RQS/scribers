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

  it('normalizes missing .typ extension and emits submitted', () => {
    const emitted: string[] = [];
    component.submitted.subscribe((name) => emitted.push(name));

    component.onInput('cap2');
    component.submit();

    expect(emitted).toEqual(['cap2.typ']);
    expect(component.localError()).toBeNull();
  });

  it('rejects main.typ and non-.typ extensions when requireTyp is true', () => {
    const emitted: string[] = [];
    component.submitted.subscribe((name) => emitted.push(name));

    component.onInput('main.typ');
    component.submit();
    expect(emitted).toEqual([]);
    expect(component.localError()).toContain('main.typ');

    component.onInput('notas.txt');
    component.submit();
    expect(emitted).toEqual([]);
    expect(component.localError()).toContain('.typ');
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
