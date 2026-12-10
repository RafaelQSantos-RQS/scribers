import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../public/i18n/en.json';
import { PdfExportOptions } from '../models/pdf-export-options';
import { PdfExportDialog } from './pdf-export-dialog';

describe('PdfExportDialog', () => {
  let component: PdfExportDialog;
  let fixture: ComponentFixture<PdfExportDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        PdfExportDialog,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PdfExportDialog);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('visible', true);
    fixture.componentRef.setInput('standards', [
      { value: 'default', label: 'Default (PDF 1.7)', unavailableWithUa1: false },
      { value: '2.0', label: 'PDF 2.0', unavailableWithUa1: true },
    ]);
    await fixture.whenStable();
  });

  it('renders translated labels and hints instead of catalog keys', () => {
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Export');
    expect(text).toContain('Exports the main file, main.typ, with any unsaved edits.');
    expect(text).toContain('Pages and ranges, such as 1-3, 5, 8-.');
    expect(text).toContain('Needs a document title: #set document(title: ...).');
    expect(text).toContain('Adds the structure screen readers follow.');
    expect(text).toContain('Export asks where to save the file.');
    expect(text).not.toContain('pagesHint');
    expect(text).not.toContain('pdfExport.');
  });

  function emitted(): PdfExportOptions[] {
    const values: PdfExportOptions[] = [];
    component.exported.subscribe((value) => values.push(value));
    return values;
  }

  it('emits defaults when nothing is changed', () => {
    const values = emitted();

    component.submit();

    expect(values).toEqual([{ pages: '', standard: 'default', accessible: false, tagged: true }]);
  });

  it('forces tagged and resets an incompatible standard when UA-1 is enabled', () => {
    const values = emitted();
    component.tagged.set(false);
    component.standard.set('2.0');

    component.onAccessibleChange(true);
    component.submit();

    expect(component.tagged()).toBe(true);
    expect(values).toEqual([{ pages: '', standard: 'default', accessible: true, tagged: true }]);
    expect(component.availableStandards().find((option) => option.value === '2.0')?.disabled).toBe(
      true,
    );
  });

  it('rejects malformed page ranges', () => {
    const values = emitted();
    component.pages.set('1-3,abc');

    component.submit();

    expect(values).toEqual([]);
    expect(component.localError()).toBeTruthy();
  });
});
