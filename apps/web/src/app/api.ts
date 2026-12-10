import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { CompileResult } from './models/compile-result';
import { Project } from './models/project';
import {
  DEFAULT_PDF_EXPORT_OPTIONS,
  PdfExportOptions,
  PdfStandardOption,
} from './models/pdf-export-options';
import { ProjectFile } from './models/project-file';

@Service()
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  listProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.base}/projects`);
  }

  createProject(name: string): Observable<Project> {
    return this.http.post<Project>(`${this.base}/projects`, { name });
  }

  getProject(id: string): Observable<Project> {
    return this.http.get<Project>(`${this.base}/projects/${id}`);
  }

  deleteProject(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/projects/${id}`);
  }

  listFiles(projectId: string): Observable<ProjectFile[]> {
    return this.http.get<ProjectFile[]>(`${this.base}/projects/${projectId}/files`);
  }

  readFile(projectId: string, name: string): Observable<string> {
    return this.http.get(`${this.base}/projects/${projectId}/files/item/${this.encodePath(name)}`, {
      responseType: 'text',
    });
  }

  createFile(projectId: string, name: string): Observable<ProjectFile> {
    return this.http.post<ProjectFile>(`${this.base}/projects/${projectId}/files`, { name });
  }

  createFolder(projectId: string, path: string): Observable<ProjectFile> {
    return this.http.post<ProjectFile>(`${this.base}/projects/${projectId}/folders`, {
      name: path,
    });
  }

  writeFile(projectId: string, name: string, content: string): Observable<void> {
    return this.http.put<void>(
      `${this.base}/projects/${projectId}/files/item/${this.encodePath(name)}`,
      content,
    );
  }

  renameFile(projectId: string, name: string, newName: string): Observable<void> {
    return this.http.patch<void>(
      `${this.base}/projects/${projectId}/files/item/${this.encodePath(name)}`,
      { newName },
    );
  }

  deleteFile(projectId: string, name: string): Observable<void> {
    return this.http.delete<void>(
      `${this.base}/projects/${projectId}/files/item/${this.encodePath(name)}`,
    );
  }

  uploadFile(projectId: string, file: File, folder?: string): Observable<ProjectFile> {
    const form = new FormData();
    form.append('file', file);
    if (folder) {
      form.append('folder', folder);
    }
    return this.http.post<ProjectFile>(`${this.base}/projects/${projectId}/files/upload`, form);
  }

  compile(projectId: string): Observable<CompileResult> {
    return this.http.post<CompileResult>(`${this.base}/projects/${projectId}/compile`, null);
  }

  previewUrl(projectId: string, page: number, generation: number): string {
    return `${this.base}/projects/${projectId}/preview?page=${page}&generation=${generation}`;
  }

  pdfStandards(): Observable<PdfStandardOption[]> {
    return this.http.get<PdfStandardOption[]>(`${this.base}/pdf-standards`);
  }

  pdfUrl(projectId: string, generation: number, options?: PdfExportOptions): string {
    const params = new URLSearchParams({ generation: String(generation) });
    if (options?.pages.trim()) {
      params.set('pages', options.pages.trim());
    }
    if (options && options.standard !== 'default') {
      params.set('standard', options.standard);
    }
    if (options?.accessible) {
      params.set('accessible', 'true');
    }
    if (options && options.tagged !== DEFAULT_PDF_EXPORT_OPTIONS.tagged) {
      params.set('tagged', String(options.tagged));
    }
    return `${this.base}/projects/${projectId}/pdf?${params}`;
  }

  private encodePath(path: string): string {
    return path.split('/').map(encodeURIComponent).join('/');
  }
}
