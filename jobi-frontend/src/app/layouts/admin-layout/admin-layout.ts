import {
  Component,
  HostListener,
  computed,
  inject,
  signal
} from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LogoutConfirmation } from '../../shared/components/logout-confirmation/logout-confirmation';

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
export class AdminLayout {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly sidebarCollapsed = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly logoutConfirmationOpen = signal(false);
  readonly user = this.authService.currentUser;

  readonly fullName = computed(() => {
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}` : 'Administrador';
  });

  readonly initials = computed(() => {
    const user = this.user();
    return user
      ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
      : 'A';
  });

  readonly menuItems = [
    { name: 'Inicio administrativo', icon: 'dashboard', route: '/admin/dashboard' },
    { name: 'Usuarios', icon: 'users', route: '/admin/users' },
    { name: 'Empleadores', icon: 'employers', route: '/admin/employers' },
    { name: 'Ofertas laborales', icon: 'jobOffers', route: '/admin/job-offers' },
    { name: 'Postulaciones', icon: 'applications', route: '/admin/applications' },
    { name: 'Contratos', icon: 'contracts', route: '/admin/contracts' }
  ];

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
    if (target instanceof Element && !target.closest('.user-menu-container')) {
      this.closeUserMenu();
    }
  }

  goHome(): void {
    void this.router.navigate(['/']);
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
    void this.router.navigate(['/']);
  }
}
