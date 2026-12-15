import {
  Component,
  OnInit,
  HostListener,
  inject,
  signal,
  computed
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../../core/services/auth.service';
import {
  EmploymentType,
  JobOffer
} from '../../../../core/models/job-offer.model';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { LogoutConfirmation } from '../../../../shared/components/logout-confirmation/logout-confirmation';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, LogoutConfirmation],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomePage implements OnInit {

  private readonly jobOfferService = inject(JobOfferService);
  private readonly router = inject(Router);

  readonly authService = inject(AuthService);

  readonly jobOffers = signal<JobOffer[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly userMenuOpen = signal(false);
  readonly logoutConfirmationOpen = signal(false);
  readonly selectedCategory = signal('Todas');
  readonly employmentTypeFilter =
    signal<EmploymentType | 'TODAS' | 'SIN_CLASIFICAR'>('TODAS');

  readonly categories = [
    { name: 'Tecnología', icon: '💻' },
    { name: 'Construcción', icon: '🏗️' },
    { name: 'Diseño', icon: '🎨' },
    { name: 'Educación', icon: '📚' },
    { name: 'Comercio', icon: '🛒' },
    { name: 'Servicios', icon: '🔧' }
  ];

  readonly filteredJobOffers = computed(() => {
    return this.jobOffers();
  });

  private latestSearchRequest = 0;

  ngOnInit(): void {
    this.loadJobOffers();
  }

  loadJobOffers(): void {

    this.loading.set(true);
    this.error.set('');

    const requestId = ++this.latestSearchRequest;
    const employmentType = this.employmentTypeFilter();
    const filters = {
      category: this.selectedCategory() === 'Todas'
        ? undefined
        : this.selectedCategory(),
      employmentType: employmentType === 'FORMAL'
          || employmentType === 'INFORMAL'
        ? employmentType
        : undefined,
      unclassified: employmentType === 'SIN_CLASIFICAR'
        ? true
        : undefined
    };

    this.jobOfferService.searchJobOffers(filters).subscribe({

      next: (jobOffers) => {
        if (requestId !== this.latestSearchRequest) {
          return;
        }

        this.jobOffers.set(jobOffers);

        this.loading.set(false);

      },

      error: (err) => {
        if (requestId !== this.latestSearchRequest) {
          return;
        }

        console.error('Error al cargar ofertas:', err);

        this.error.set(
          'No se pudieron cargar las ofertas laborales.'
        );

        this.loading.set(false);

      }

    });

  }

  selectCategory(category: string): void {

    this.selectedCategory.set(category);
    this.loadJobOffers();

    document.getElementById('job-offers')
      ?.scrollIntoView({ behavior: 'smooth' });

  }

  selectEmploymentType(value: string): void {
    if (value === 'FORMAL' || value === 'INFORMAL'
        || value === 'SIN_CLASIFICAR' || value === 'TODAS') {
      this.employmentTypeFilter.set(value);
      this.loadJobOffers();
    }
  }

  clearOfferFilters(): void {
    this.selectedCategory.set('Todas');
    this.employmentTypeFilter.set('TODAS');
    this.loadJobOffers();
  }

  formatEmploymentType(type: EmploymentType | null): string {
    if (type === 'FORMAL') return 'Empleo formal';
    if (type === 'INFORMAL') return 'Empleo informal';
    return 'Pendiente de clasificación';
  }

  formatEmploymentTypeFilter(
    type: EmploymentType | 'TODAS' | 'SIN_CLASIFICAR'
  ): string {
    if (type === 'SIN_CLASIFICAR') return 'Pendiente de clasificación';
    if (type === 'TODAS') return 'Todos los tipos';
    return this.formatEmploymentType(type);
  }

  toggleUserMenu(): void {

    this.userMenuOpen.update(value => !value);

  }

  closeUserMenu(): void {

    this.userMenuOpen.set(false);

  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape(): void {

    this.closeUserMenu();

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

  getInitials(): string {

    const user = this.authService.currentUser();

    if (!user) {
      return 'U';
    }

    return (
      user.firstName.charAt(0) +
      user.lastName.charAt(0)
    ).toUpperCase();

  }

  getRoleLabel(): string {

    const roles = this.authService.roles();

    if (roles.includes('ADMIN')) {
      return 'Administrador';
    }

    if (
      roles.includes('EMPLEADOR') &&
      roles.includes('TRABAJADOR')
    ) {
      return 'Trabajador / Empleador';
    }

    if (roles.includes('EMPLEADOR')) {
      return 'Empleador';
    }

    if (roles.includes('TRABAJADOR')) {
      return 'Trabajador';
    }

    return 'Usuario';

  }

  logout(): void {

    this.logoutConfirmationOpen.set(false);
    this.authService.logout();
    this.closeUserMenu();
    void this.router.navigate(['/login']);

  }

  requestLogout(): void {
    this.closeUserMenu();
    this.logoutConfirmationOpen.set(true);
  }

  cancelLogout(): void {
    this.logoutConfirmationOpen.set(false);

  }

}