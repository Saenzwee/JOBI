
import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout, LayoutConfig } from '../base-layout';

@Component({
  selector: 'app-employer-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: '../workspace-layout.html',
  styleUrl: './employer-layout.css'
})
export class EmployerLayout extends BaseLayout {

  protected readonly defaultName = 'Empleador';
  protected readonly defaultInitial = 'E';

  readonly layoutConfig: LayoutConfig = {
    role: 'employer',
    workspaceTitle: 'Espacio empresarial',
    roleName: 'Empleador',
    navigationLabel: 'Menú del empleador',
    breadcrumbTitle: 'Mi espacio empresarial',
    accountTitle: 'Mi cuenta empresarial',
    showNotifications: true,
    profileRoute: '/employer/profile',
    profileLabel: 'Perfil empresarial'
  };

  readonly menuItems = [
    {
      name: 'Panel principal',
      icon: 'dashboard',
      route: '/employer/dashboard'
    },
    {
      name: 'Perfil empresarial',
      icon: 'company',
      route: '/employer/profile'
    },
    {
      name: 'Mis ofertas laborales',
      icon: 'jobOffers',
      route: '/employer/job-offers'
    },
    {
      name: 'Postulantes recibidos',
      icon: 'applications',
      route: '/employer/applications'
    },
    {
      name: 'Mis contratos',
      icon: 'contracts',
      route: '/employer/contracts'
    }
  ];
}
