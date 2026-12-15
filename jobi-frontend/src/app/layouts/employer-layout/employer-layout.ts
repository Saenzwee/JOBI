
import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout } from '../base-layout';

import {
  EMPLOYER_LAYOUT_CONFIG,
  EMPLOYER_MENU_ITEMS
} from '../layout-config';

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

  readonly layoutConfig = EMPLOYER_LAYOUT_CONFIG;
  readonly menuItems = EMPLOYER_MENU_ITEMS.map(item => ({ ...item }));
}
