import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout } from '../base-layout';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: './admin-layout.html',
  styleUrl: '../worker-layout/worker-layout.css'
})
export class AdminLayout extends BaseLayout {

  protected readonly defaultName = 'Administrador';
  protected readonly defaultInitial = 'A';

  readonly menuItems = [
    { name: 'Inicio administrativo', icon: 'dashboard', route: '/admin/dashboard' },
    { name: 'Usuarios', icon: 'users', route: '/admin/users' },
    { name: 'Empleadores', icon: 'employers', route: '/admin/employers' },
    { name: 'Ofertas laborales', icon: 'jobOffers', route: '/admin/job-offers' },
    { name: 'Postulaciones', icon: 'applications', route: '/admin/applications' },
    { name: 'Contratos', icon: 'contracts', route: '/admin/contracts' }
  ];
}