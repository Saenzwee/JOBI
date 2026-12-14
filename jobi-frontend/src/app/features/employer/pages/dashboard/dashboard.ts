import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../core/services/auth.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { ContractService } from '../../../../core/services/contract.service';
import { Application } from '../../../../core/models/application.model';
import { Contract } from '../../../../core/models/contract.model';
import { EmployerProfile } from '../../../../core/models/employer-profile.model';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';
import { EmployerContextService } from '../../services/employer-context.service';

@Component({
  selector: 'app-employer-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: '../../employer-pages.css'
})
export class EmployerDashboard implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly contextService = inject(EmployerContextService);
  private readonly applicationService = inject(ApplicationService);
  private readonly contractService = inject(ContractService);

  readonly user = this.authService.currentUser;
  readonly profile = signal<EmployerProfile | null>(null);
  readonly jobOffers = signal<EmployerJobOffer[]>([]);
  readonly applications = signal<Application[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly userName = computed(() => {
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}` : 'Empleador';
  });

  readonly employerName = computed(
    () => this.profile()?.companyName?.trim() || this.userName()
  );

  readonly activeJobOffers = computed(
    () => this.jobOffers().filter(item => item.status === 'ACTIVA').length
  );

  readonly pendingApplications = computed(
    () => this.applications().filter(item => item.status === 'PENDIENTE').length
  );

  readonly recentJobOffers = computed(() =>
    [...this.jobOffers()]
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 4)
  );

  readonly recentApplications = computed(() =>
    [...this.applications()]
      .sort((a, b) => b.applicationDate.localeCompare(a.applicationDate))
      .slice(0, 5)
  );

  readonly currentDate = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  readonly metrics = computed(() => [
    {
      title: 'Ofertas activas',
      value: this.activeJobOffers(),
      description: 'Publicadas y disponibles',
      route: '/employer/job-offers',
      icon: 'offers',
      color: 'blue'
    },
    {
      title: 'Postulaciones',
      value: this.applications().length,
      description: `${this.pendingApplications()} pendientes de revisión`,
      route: '/employer/applications',
      icon: 'applications',
      color: 'purple'
    },
    {
      title: 'Contratos',
      value: this.contracts().length,
      description: `${this.contracts().filter(item => item.status === 'ACTIVO').length} activos`,
      route: '/employer/contracts',
      icon: 'contracts',
      color: 'green'
    }
  ]);

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.error.set('');

    this.contextService.loadContext().pipe(
      switchMap(context => {
        this.profile.set(context.profile);
        this.jobOffers.set(context.jobOffers);

        return forkJoin({
          applications: this.combineLists(
            context.jobOffers.map(offer =>
              this.applicationService.getApplicationsByJobOffer(offer.id)
            )
          ),
          contracts: this.contractService.getMyEmployerContracts()
        });
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: result => {
        this.applications.set(result.applications);
        this.contracts.set(result.contracts);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(this.getLoadError(error));
        this.loading.set(false);
      }
    });
  }

  formatSalary(salary: number | null): string {
    if (salary === null) {
      return 'A convenir';
    }

    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      maximumFractionDigits: 2
    }).format(salary);
  }

  formatDate(date: string): string {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) {
      return 'Fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-PE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(value);
  }

  getInitials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2)
      .map(part => part.charAt(0)).join('').toUpperCase() || 'J';
  }

  private combineLists<T>(requests: Observable<T[]>[]): Observable<T[]> {
    return requests.length
      ? forkJoin(requests).pipe(map(items => items.flat()))
      : of([]);
  }

  private getLoadError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
      }
      if (error.status === 403) {
        return 'No tienes permiso para consultar esta información.';
      }
      if (error.status === 0) {
        return 'No se pudo establecer conexión con el servidor.';
      }
    }

    return 'No se pudo cargar el panel. Inténtalo nuevamente o revisa tu perfil.';
  }
}
