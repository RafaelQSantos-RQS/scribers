import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';

import en from '../../../public/i18n/en.json';
import { Diagnostic } from '../models/diagnostic';
import { DiagnosticsPanel } from './diagnostics-panel';

describe('DiagnosticsPanel', () => {
  let component: DiagnosticsPanel;
  let fixture: ComponentFixture<DiagnosticsPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        DiagnosticsPanel,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [provideTranslocoMessageformat()],
    }).compileComponents();

    fixture = TestBed.createComponent(DiagnosticsPanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('remains closed when diagnostics is empty and opens/closes automatically', async () => {
    expect(fixture.nativeElement.querySelector('.diagnostics')).toBeNull();

    const items: Diagnostic[] = [
      {
        severity: 'error',
        file: 'main.typ',
        line: 3,
        column: 10,
        message: 'file not found (ausente.typ)',
      },
    ];
    fixture.componentRef.setInput('diagnostics', items);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.diagnostics')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('main.typ:3:10');
    expect(fixture.nativeElement.textContent).toContain('file not found (ausente.typ)');

    fixture.componentRef.setInput('diagnostics', []);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.diagnostics')).toBeNull();
  });

  it('distinguishes error and warning severities and handles null line/column', async () => {
    const items: Diagnostic[] = [
      {
        severity: 'error',
        file: 'main.typ',
        line: 2,
        column: 5,
        message: 'unknown variable',
      },
      {
        severity: 'warning',
        file: 'capitulo.typ',
        line: null as unknown as number,
        column: null as unknown as number,
        message: 'unused label',
      },
    ];
    fixture.componentRef.setInput('diagnostics', items);
    await fixture.whenStable();

    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('.diagnostic__badge'),
    ) as HTMLElement[];
    const locations = Array.from(
      fixture.nativeElement.querySelectorAll('.diagnostic__location'),
    ) as HTMLElement[];

    expect(badges.length).toBe(2);
    expect(badges[0].textContent?.trim()).toBe('Error');
    expect(badges[0].classList.contains('diagnostic__badge--error')).toBe(true);
    expect(badges[0].classList.contains('diagnostic__badge--warning')).toBe(false);

    expect(badges[1].textContent?.trim()).toBe('Warning');
    expect(badges[1].classList.contains('diagnostic__badge--warning')).toBe(true);
    expect(badges[1].classList.contains('diagnostic__badge--error')).toBe(false);

    expect(locations[0].textContent?.trim()).toBe('main.typ:2:5');
    expect(locations[1].textContent?.trim()).toBe('capitulo.typ');
  });

  it('emits diagnosticSelected when an item is clicked', async () => {
    const items: Diagnostic[] = [
      {
        severity: 'error',
        file: 'capitulo.typ',
        line: 4,
        column: 2,
        message: 'unclosed delimiter',
      },
    ];
    const emitted: Diagnostic[] = [];
    component.diagnosticSelected.subscribe((d) => emitted.push(d));

    fixture.componentRef.setInput('diagnostics', items);
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector('.diagnostic') as HTMLButtonElement;
    button.click();

    expect(emitted).toEqual([items[0]]);
  });
});
