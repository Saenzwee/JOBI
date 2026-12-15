
import { Component } from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';
import { BaseLayout } from '../base-layout';

import {
  WORKER_LAYOUT_CONFIG,
  WORKER_MENU_ITEMS
} from '../layout-config';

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

  readonly layoutConfig = WORKER_LAYOUT_CONFIG;
  readonly menuItems = WORKER_MENU_ITEMS.map(item => ({ ...item }));
}
