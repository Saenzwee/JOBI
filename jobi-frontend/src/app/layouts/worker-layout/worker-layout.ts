
import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout, LayoutConfig } from '../base-layout';

@Component({
  selector: 'app-worker-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: '../workspace-layout.html',
  styleUrl: './worker-layout.css'
})
export class WorkerLayout extends BaseLayout {

  protected readonly defaultName = 'Usuario';
  protected readonly defaultInitial = 'U';

  readonly layoutConfig: LayoutConfig = {
    role: 'worker',
    workspaceTitle: 'Espacio de trabajo',
    roleName: 'Trabajador',
    navigationLabel: 'Menú del trabajador',
    breadcrumbTitle: 'Mi espacio de trabajo',
    accountTitle: 'Mi cuenta',
    showNotifications: true,
    profileRoute: '/worker/profile',
    profileLabel: 'Mi perfil profesional'
  };

  readonly menuItems = [
    {
      name: 'Panel principal',
      icon: 'dashboard',
      route: '/worker/dashboard'
    },
    {
      name: 'Mi perfil profesional',
      icon: 'profile',
      route: '/worker/profile'
    },
    {
      name: 'Buscar empleo',
      icon: 'search',
      route: '/worker/job-search'
    },
    {
      name: 'Mis postulaciones',
      icon: 'applications',
      route: '/worker/applications'
    },
    {
      name: 'Mis contratos',
      icon: 'contracts',
      route: '/worker/contracts'
    }
  ];
}
