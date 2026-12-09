import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { vi } from 'vitest';

import en from '../../../public/i18n/en.json';
import { ApiService } from '../api';
import { Project } from '../models/project';
import { ProjectList } from './project-list';

describe('ProjectList', () => {
  let component: ProjectList;
  let fixture: ComponentFixture<ProjectList>;
  let api: {
    listProjects: ReturnType<typeof vi.fn>;
    createProject: ReturnType<typeof vi.fn>;
    deleteProject: ReturnType<typeof vi.fn>;
  };

  const project: Project = { id: '1', name: 'Teste', created_at: '', updated_at: '' };

  beforeEach(async () => {
    api = {
      listProjects: vi.fn(() => of([project])),
      createProject: vi.fn(() => of(project)),
      deleteProject: vi.fn(() => of(undefined)),
    };
    await TestBed.configureTestingModule({
      imports: [
        ProjectList,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [provideRouter([]), { provide: ApiService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and list projects', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Teste');
  });

  it('creates a project and refreshes the list', async () => {
    component.newProjectName.set('Novo');
    component.create();
    await fixture.whenStable();

    expect(api.createProject).toHaveBeenCalledWith('Novo');
    expect(api.listProjects).toHaveBeenCalledTimes(2);
    expect(component.createVisible()).toBe(false);
  });

  it('keeps the project on cancel and deletes it on confirm', async () => {
    component.askDelete(project);
    component.cancelDelete();
    expect(api.deleteProject).not.toHaveBeenCalled();

    component.delete();
    await fixture.whenStable();
    expect(api.deleteProject).toHaveBeenCalledWith('1');
    expect(api.listProjects).toHaveBeenCalledTimes(2);
  });

  it('navigates to the editor route', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.openProject(project);

    expect(navigate).toHaveBeenCalledWith(['/p', '1']);
  });
});
