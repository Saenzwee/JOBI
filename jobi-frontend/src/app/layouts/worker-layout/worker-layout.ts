import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout } from '../base-layout';

@Component({
  selector: 'app-worker-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: './worker-layout.html',
  styleUrl: './worker-layout.css'
})
export class WorkerLayout extends BaseLayout {

  protected readonly defaultName = 'Usuario';
  protected readonly defaultInitial = 'U';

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

  goToMyProfile(): void {
    this.navigateToProfile('/worker/profile');
  }
}