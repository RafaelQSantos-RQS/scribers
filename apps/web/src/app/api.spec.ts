import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiService } from './api';
import { DEFAULT_PDF_EXPORT_OPTIONS } from './models/pdf-export-options';

describe('ApiService', () => {
  let service: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('preserves slashes while encoding segments in /files/item/* routes', () => {
    service.readFile('p1', 'chapters/intro part 1.typ').subscribe();
    const readReq = http.expectOne('/api/projects/p1/files/item/chapters/intro%20part%201.typ');
    expect(readReq.request.method).toBe('GET');
    readReq.flush('hello');

    service.writeFile('p1', 'chapters/intro.typ', 'content').subscribe();
    const writeReq = http.expectOne('/api/projects/p1/files/item/chapters/intro.typ');
    expect(writeReq.request.method).toBe('PUT');
    expect(writeReq.request.body).toBe('content');
    writeReq.flush(null);

    service.renameFile('p1', 'chapters/intro.typ', 'chapters/ch1.typ').subscribe();
    const renameReq = http.expectOne('/api/projects/p1/files/item/chapters/intro.typ');
    expect(renameReq.request.method).toBe('PATCH');
    expect(renameReq.request.body).toEqual({ newName: 'chapters/ch1.typ' });
    renameReq.flush(null);

    service.deleteFile('p1', 'chapters/ch1.typ').subscribe();
    const deleteReq = http.expectOne('/api/projects/p1/files/item/chapters/ch1.typ');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
  });

  it('creates folders via POST /folders', () => {
    service.createFolder('p1', 'chapters/drafts').subscribe();
    const req = http.expectOne('/api/projects/p1/folders');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'chapters/drafts' });
    req.flush({ name: 'chapters/drafts', kind: 'folder', size: 0 });
  });

  it('uploads files with optional folder field', () => {
    const file = new File(['data'], 'refs.bib', { type: 'text/plain' });

    service.uploadFile('p1', file).subscribe();
    const rootReq = http.expectOne('/api/projects/p1/files/upload');
    expect(rootReq.request.method).toBe('POST');
    expect((rootReq.request.body as FormData).get('file')).toBe(file);
    expect((rootReq.request.body as FormData).get('folder')).toBeNull();
    rootReq.flush({ name: 'refs.bib', kind: 'file', size: 4 });

    service.uploadFile('p1', file, 'refs').subscribe();
    const folderReq = http.expectOne('/api/projects/p1/files/upload');
    expect(folderReq.request.method).toBe('POST');
    expect((folderReq.request.body as FormData).get('file')).toBe(file);
    expect((folderReq.request.body as FormData).get('folder')).toBe('refs');
    folderReq.flush({ name: 'refs/refs.bib', kind: 'file', size: 4 });
  });

  it('loads the PDF standards from the server', () => {
    service.pdfStandards().subscribe();
    const req = http.expectOne('/api/pdf-standards');
    expect(req.request.method).toBe('GET');
    req.flush([{ value: 'a-4e', label: 'PDF/A-4e (archival)', unavailableWithUa1: true }]);
  });

  it('builds the PDF url with only the non-default export options', () => {
    expect(service.pdfUrl('p1', 2)).toBe('/api/projects/p1/pdf?generation=2');
    expect(service.pdfUrl('p1', 2, DEFAULT_PDF_EXPORT_OPTIONS)).toBe(
      '/api/projects/p1/pdf?generation=2',
    );
    expect(
      service.pdfUrl('p1', 2, {
        pages: '1-3,5',
        standard: '2.0',
        accessible: false,
        tagged: false,
      }),
    ).toBe('/api/projects/p1/pdf?generation=2&pages=1-3%2C5&standard=2.0&tagged=false');
    expect(
      service.pdfUrl('p1', 2, {
        pages: '',
        standard: 'default',
        accessible: true,
        tagged: true,
      }),
    ).toBe('/api/projects/p1/pdf?generation=2&accessible=true');
  });
});
