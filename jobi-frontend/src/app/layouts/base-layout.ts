
import {
  Directive,
  HostListener,
  computed,
  inject,
  signal
} from '@angular/core';

import { Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

export interface LayoutConfig {
  role: 'admin' | 'employer' | 'worker';
  workspaceTitle: string;
  roleName: string;
  navigationLabel: string;
  breadcrumbTitle: string;
  accountTitle: string;
  showNotifications: boolean;
  profileRoute?: string;
  profileLabel?: string;
}

@Directive()
export abstract class BaseLayout {

  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected abstract readonly defaultName: string;
  protected abstract readonly defaultInitial: string;

  abstract readonly layoutConfig: LayoutConfig;

  readonly sidebarCollapsed = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly logoutConfirmationOpen = signal(false);

  readonly user = this.authService.currentUser;

  readonly fullName = computed(() => {
    const user = this.user();

    return user
      ? `${user.firstName} ${user.lastName}`
      : this.defaultName;
  });

  readonly initials = computed(() => {
    const user = this.user();

    return user
      ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
      : this.defaultInitial;
  });

  toggleSidebar(): void {
    this.sidebarCollapsed.update(value => !value);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(value => !value);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update(value => !value);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.closeUserMenu();
    this.closeMobileMenu();
  }

  @HostListener('document:click', ['$event'])
  handleOutsideClick(event: MouseEvent): void {
    const target = event.target;

    if (
      target instanceof Element &&
      !target.closest('.user-menu-container')
    ) {
      this.closeUserMenu();
    }
  }

  goHome(): void {
    void this.router.navigate(['/']);
  }

  protected navigateToProfile(route: string): void {
    this.closeUserMenu();
    void this.router.navigate([route]);
  }

  goToMyProfile(): void {
    const route = this.layoutConfig.profileRoute;

    if (route) {
      this.navigateToProfile(route);
    }
  }

  requestLogout(): void {
    this.closeUserMenu();
    this.closeMobileMenu();
    this.logoutConfirmationOpen.set(true);
  }

  cancelLogout(): void {
    this.logoutConfirmationOpen.set(false);
  }

  logout(): void {
    this.logoutConfirmationOpen.set(false);
    this.authService.logout();
    this.closeUserMenu();
    this.closeMobileMenu();
    this.goHome();
  }
}
