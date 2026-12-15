
import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout } from '../base-layout';

import {
  ADMIN_LAYOUT_CONFIG,
  ADMIN_MENU_ITEMS
} from '../layout-config';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: '../workspace-layout.html',
  styleUrl: '../worker-layout/worker-layout.css'
})
export class AdminLayout extends BaseLayout {

  protected readonly defaultName = 'Administrador';
  protected readonly defaultInitial = 'A';

  readonly layoutConfig = ADMIN_LAYOUT_CONFIG;
  readonly menuItems = ADMIN_MENU_ITEMS.map(item => ({ ...item }));
}
