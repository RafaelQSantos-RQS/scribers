import { Routes } from '@angular/router';

import { ProjectList } from './project-list/project-list';

export const routes: Routes = [
  { path: '', component: ProjectList },
  {
    path: 'p/:id',
    loadComponent: () => import('./workspace/workspace').then((m) => m.Workspace),
  },
  { path: '**', redirectTo: '/' },
];
