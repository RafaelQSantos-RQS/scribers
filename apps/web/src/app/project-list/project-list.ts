import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { InputTextModule } from '@openng/optimus-ui/inputtext';

import { ApiService } from '../api';
import { Project } from '../models/project';

@Component({
  imports: [ButtonModule, DialogModule, InputTextModule, TranslocoDirective],
  selector: 'app-project-list',
  styleUrl: './project-list.css',
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly projects = signal<Project[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly createVisible = signal(false);
  readonly newProjectName = signal('');
  readonly deleteVisible = signal(false);
  readonly deleteTarget = signal<Project | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(this.transloco.translate('projectList.errors.load'));
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.newProjectName.set('');
    this.error.set(null);
    this.createVisible.set(true);
  }

  cancelCreate(): void {
    this.createVisible.set(false);
  }

  create(): void {
    const name = this.newProjectName().trim();
    if (!name) return;

    this.error.set(null);
    this.api.createProject(name).subscribe({
      next: () => {
        this.createVisible.set(false);
        this.load();
      },
      error: () => this.error.set(this.transloco.translate('projectList.errors.create')),
    });
  }

  openProject(project: Project): void {
    void this.router.navigate(['/p', project.id]);
  }

  askDelete(project: Project): void {
    this.deleteTarget.set(project);
    this.error.set(null);
    this.deleteVisible.set(true);
  }

  cancelDelete(): void {
    this.deleteVisible.set(false);
  }

  delete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.error.set(null);
    this.api.deleteProject(target.id).subscribe({
      next: () => {
        this.deleteVisible.set(false);
        this.deleteTarget.set(null);
        this.load();
      },
      error: () => this.error.set(this.transloco.translate('projectList.errors.delete')),
    });
  }
}
