import {
  Component,
  OnInit,
  DestroyRef,
  inject,
  signal,
  computed
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../../../core/services/auth.service';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { WorkerProfileService } from '../../../../core/services/worker-profile.service';
import { ContractService } from '../../../../core/services/contract.service';

import {
  EmploymentType,
  JobOffer
} from '../../../../core/models/job-offer.model';
import { Application } from '../../../../core/models/application.model';
import { WorkerProfile } from '../../../../core/models/worker-profile.model';
import { Contract } from '../../../../core/models/contract.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);
  private readonly ofertaService = inject(JobOfferService);
  private readonly postulacionService = inject(ApplicationService);
  private readonly profileService = inject(WorkerProfileService);
  private readonly contractService = inject(ContractService);

  readonly user = this.authService.currentUser;

  readonly jobOffers = signal<JobOffer[]>([]);
  readonly applications = signal<Application[]>([]);
  readonly profile = signal<WorkerProfile | null>(null);
  readonly contracts = signal<Contract[]>([]);

  readonly loading = signal(true);
  readonly loadingApplications = signal(true);
  readonly loadingProfile = signal(true);
  readonly loadingContracts = signal(true);

  readonly error = signal('');
  readonly applicationsError = signal('');
  readonly profileError = signal('');
  readonly contractsError = signal('');

  readonly profileNotRegistered = signal(false);
  readonly profileRequiredForApplications = signal(false);

  readonly userName = computed(() =>
    this.user()?.firstName ?? 'Trabajador'
  );

  readonly currentDate = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  readonly refreshing = computed(() =>
    this.loading()
    || this.loadingApplications()
    || this.loadingProfile()
    || this.loadingContracts()
  );

  readonly totalJobOffers = computed(() =>
    this.jobOffers().length
  );

  readonly recentJobOffers = computed(() =>
    [...this.jobOffers()]
      .sort((a, b) =>
        new Date(b.publishedAt).getTime()
        - new Date(a.publishedAt).getTime()
      )
      .slice(0, 3)
  );

  readonly totalApplications = computed(() =>
    this.applications().length
  );

  readonly pendingApplications = computed(() =>
    this.applications().filter(
      item => item.status === 'PENDIENTE'
    ).length
  );

  readonly acceptedApplications = computed(() =>
    this.applications().filter(
      item => item.status === 'ACEPTADA'
    ).length
  );

  readonly rejectedApplications = computed(() =>
    this.applications().filter(
      item => item.status === 'RECHAZADA'
    ).length
  );

  readonly cancelledApplications = computed(() =>
    this.applications().filter(
      item => item.status === 'CANCELADA'
    ).length
  );

  readonly recentApplications = computed(() =>
    [...this.applications()]
      .sort((a, b) =>
        new Date(b.applicationDate).getTime()
        - new Date(a.applicationDate).getTime()
      )
      .slice(0, 3)
  );

  readonly applicationStatusSummary = computed(() => [

    {
      name: 'Pendientes',
      count: this.pendingApplications(),
      color: 'pending',
      percentage: this.calculatePercentage(
        this.pendingApplications(),
        this.totalApplications()
      )
    },

    {
      name: 'Aceptadas',
      count: this.acceptedApplications(),
      color: 'accepted',
      percentage: this.calculatePercentage(
        this.acceptedApplications(),
        this.totalApplications()
      )
    },

    {
      name: 'Rechazadas',
      count: this.rejectedApplications(),
      color: 'rejected',
      percentage: this.calculatePercentage(
        this.rejectedApplications(),
        this.totalApplications()
      )
    },

    {
      name: 'Canceladas',
      count: this.cancelledApplications(),
      color: 'cancelled',
      percentage: this.calculatePercentage(
        this.cancelledApplications(),
        this.totalApplications()
      )
    }

  ]);

  readonly totalContracts = computed(() =>
    this.contracts().length
  );

  readonly activeContracts = computed(() =>
    this.contracts().filter(
      item => item.status === 'ACTIVO'
    ).length
  );

  readonly pendingContracts = computed(() =>
    this.contracts().filter(
      item => item.status === 'PENDIENTE'
    ).length
  );

  readonly completedContracts = computed(() =>
    this.contracts().filter(
      item => item.status === 'FINALIZADO'
    ).length
  );

  readonly cancelledContracts = computed(() =>
    this.contracts().filter(
      item => item.status === 'CANCELADO'
    ).length
  );

  readonly sortedContracts = computed(() =>
    [...this.contracts()]
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
        || b.id - a.id
      )
  );

  readonly latestContract = computed(() =>
    this.sortedContracts()[0] ?? null
  );

  readonly contractStatusSummary = computed(() => [

    {
      name: 'Activos',
      count: this.activeContracts(),
      color: 'active'
    },

    {
      name: 'Pendientes',
      count: this.pendingContracts(),
      color: 'pending'
    },

    {
      name: 'Finalizados',
      count: this.completedContracts(),
      color: 'completed'
    },

    {
      name: 'Cancelados',
      count: this.cancelledContracts(),
      color: 'cancelled'
    }

  ]);

  readonly profileFields = computed(() => {

    const profile = this.profile();

    return [

      {
        name: 'Ocupación',
        completed: this.isFieldCompleted(profile?.occupation)
      },

      {
        name: 'Descripción profesional',
        completed: this.isFieldCompleted(profile?.description)
      },

      {
        name: 'Habilidades',
        completed: this.isFieldCompleted(profile?.skills)
      },

      {
        name: 'Experiencia',
        completed: this.isFieldCompleted(profile?.experience)
      },

      {
        name: 'Ubicación',
        completed: this.isFieldCompleted(profile?.location)
      },

      {
        name: 'Disponibilidad',
        completed: this.isFieldCompleted(profile?.availability)
      }

    ];

  });

  readonly completedFields = computed(() =>
    this.profileFields().filter(
      campo => campo.completed
    ).length
  );

  readonly profilePercentage = computed(() =>
    Math.round(
      this.calculatePercentage(
        this.completedFields(),
        this.profileFields().length
      )
    )
  );

  readonly profileStatus = computed(() => {

    const percentage = this.profilePercentage();

    if (percentage === 100) {
      return 'Perfil completo';
    }

    if (percentage >= 70) {
      return 'Casi completo';
    }

    if (percentage > 0) {
      return 'Perfil en progreso';
    }

    return 'Perfil sin completar';

  });

  readonly metrics = computed(() => [

    {
      title: 'Ofertas disponibles',
      value: this.loading() || this.error()
        ? '—'
        : this.totalJobOffers().toString(),
      description: this.loading()
        ? 'Cargando ofertas...'
        : this.error()
          ? 'Información no disponible'
          : 'Ofertas laborales activas',
      icon: 'jobOffers',
      color: 'blue',
      route: '/worker/job-search'
    },

    {
      title: 'Mis postulaciones',
      value: this.loadingApplications()
        || this.applicationsError()
        || this.profileRequiredForApplications()
          ? '—'
          : this.totalApplications().toString(),
      description: this.loadingApplications()
        ? 'Cargando solicitudes...'
        : this.applicationsError()
          ? 'Información no disponible'
          : this.profileRequiredForApplications()
            ? 'Completa tu perfil'
            : `${this.pendingApplications()} pendientes de respuesta`,
      icon: 'applications',
      color: 'purple',
      route: '/worker/applications'
    },

    {
      title: 'Contratos activos',
      value: this.loadingContracts()
        || this.contractsError()
          ? '—'
          : this.activeContracts().toString(),
      description: this.loadingContracts()
        ? 'Cargando contratos...'
        : this.contractsError()
          ? 'Información no disponible'
          : `${this.pendingContracts()} pendientes de aceptación`,
      icon: 'contracts',
      color: 'green',
      route: '/worker/contracts'
    }
  ]);

  ngOnInit(): void {

    this.refreshDashboard();

  }

  refreshDashboard(): void {

    this.loadJobOffers();
    this.loadApplications();
    this.loadProfile();
    this.loadContracts();

  }

  loadJobOffers(): void {

    this.loading.set(true);
    this.error.set('');

    this.ofertaService.getJobOffers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          this.jobOffers.set(
            response.filter(
              jobOffer => jobOffer.status === 'ACTIVA'
            )
          );

          this.loading.set(false);

        },

        error: () => {

          this.jobOffers.set([]);

          this.error.set(
            'No se pudieron cargar las oportunidades laborales.'
          );

          this.loading.set(false);

        }

      });

  }

  loadApplications(): void {

    this.loadingApplications.set(true);
    this.applicationsError.set('');
    this.profileRequiredForApplications.set(false);

    this.postulacionService.getMyApplications()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          this.applications.set(response);
          this.loadingApplications.set(false);

        },

        error: err => {

          this.applications.set([]);
          this.loadingApplications.set(false);

          if (err.status === 404) {

            this.profileRequiredForApplications.set(true);

            return;

          }

          this.applicationsError.set(
            'No se pudieron cargar tus postulaciones.'
          );

        }

      });

  }

  loadProfile(): void {

    this.loadingProfile.set(true);
    this.profileError.set('');
    this.profileNotRegistered.set(false);

    this.profileService.getMyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          this.profile.set(response);
          this.loadingProfile.set(false);

        },

        error: err => {

          this.profile.set(null);
          this.loadingProfile.set(false);

          if (err.status === 404) {

            this.profileNotRegistered.set(true);

            return;

          }

          this.profileError.set(
            'No se pudo cargar tu perfil profesional.'
          );

        }

      });

  }

  loadContracts(): void {

    this.loadingContracts.set(true);
    this.contractsError.set('');

    this.contractService.getMyWorkerContracts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          this.contracts.set(response);
          this.loadingContracts.set(false);

        },

        error: err => {

          this.contracts.set([]);
          this.loadingContracts.set(false);

          if (err.status === 401) {

            this.contractsError.set(
              'Tu sesión ha expirado. Inicia sesión nuevamente.'
            );

          } else if (err.status === 403) {

            this.contractsError.set(
              'No tienes permiso para consultar los contratos.'
            );

          } else if (err.status === 404) {

            this.contractsError.set(
              'No se encontró el recurso de contratos laborales.'
            );

          } else if (err.status === 0) {

            this.contractsError.set(
              'No se pudo establecer conexión con el servidor.'
            );

          } else {

            this.contractsError.set(
              'No se pudieron cargar tus contratos laborales.'
            );

          }

        }

      });

  }

  isFieldCompleted(
    value: string | null | undefined
  ): boolean {

    return typeof value === 'string'
      && value.trim().length > 0;

  }

  calculatePercentage(
    count: number,
    total: number
  ): number {

    if (total <= 0) {
      return 0;
    }

    return Math.min(
      100,
      Math.max(0, count / total * 100)
    );

  }

  clampPercentage(value: number): number {

    if (!Number.isFinite(value)) {
      return 0;
    }

    return Math.min(100, Math.max(0, value));

  }

  formatPercentage(value: number): string {

    return new Intl.NumberFormat('es-PE', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }).format(value) + '%';

  }

  formatSalary(
    salary: number | null | undefined
  ): string {

    if (salary === null || salary === undefined) {
      return 'A convenir';
    }

    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 2
    }).format(salary);

  }

  formatEmploymentType(type: EmploymentType | null): string {
    if (type === 'FORMAL') return 'Formal';
    if (type === 'INFORMAL') return 'Informal';
    return 'Pendiente de clasificación';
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

  formatContractDate(date: string | null): string {

    if (!date) {
      return 'Indeterminada';
    }

    const value = new Date(`${date}T00:00:00`);

    if (Number.isNaN(value.getTime())) {
      return 'Fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(value);

  }

  formatStatus(status: string): string {

    return status.charAt(0).toUpperCase()
      + status.slice(1).toLowerCase();

  }

  formatContractId(id: number): string {

    return String(id).padStart(3, '0');

  }

  getCompanyInitials(name: string): string {

    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase() || 'J';

  }

}