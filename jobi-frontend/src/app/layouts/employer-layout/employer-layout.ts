
import {
  Component,
  inject,
  signal,
  computed,
  HostListener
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
  selector: 'app-employer-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    LogoutConfirmation
  ],
  templateUrl: './employer-layout.html',
  styleUrl: './employer-layout.css'
})
export class EmployerLayout {

  readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  // ESTADO DEL MENÚ

  readonly sidebarCollapsed = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly logoutConfirmationOpen = signal(false);

  // INFORMACIÓN DEL USUARIO

  readonly user = this.authService.currentUser;

  readonly fullName = computed(() => {

    const user = this.user();

    if (!user) {
      return 'Empleador';
    }

    return `${user.firstName} ${user.lastName}`;
  });

  readonly initials = computed(() => {

    const user = this.user();

    if (!user) {
      return 'E';
    }

    return (
      user.firstName.charAt(0) +
      user.lastName.charAt(0)
    ).toUpperCase();
  });

  // MENÚ EMPRESARIAL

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

  // CONTROL DEL SIDEBAR

  toggleSidebar(): void {
    this.sidebarCollapsed.update(value => !value);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(value => !value);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  // MENÚ DEL USUARIO

  toggleUserMenu(): void {
    this.userMenuOpen.update(value => !value);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  // EVENTOS DEL DOCUMENTO

  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.closeUserMenu();
    this.closeMobileMenu();
  }

  @HostListener('document:click', ['$event'])
  handleOutsideClick(event: MouseEvent): void {

    const elemento = event.target;

    if (
      elemento instanceof Element &&
      !elemento.closest('.user-menu-container')
    ) {
      this.closeUserMenu();
    }
  }

  // NAVEGACIÓN

  goHome(): void {
    void this.router.navigate(['/']);
  }

  goToMyProfile(): void {

    this.closeUserMenu();

    void this.router.navigate(['/employer/profile']);
  }

  // CERRAR SESIÓN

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
