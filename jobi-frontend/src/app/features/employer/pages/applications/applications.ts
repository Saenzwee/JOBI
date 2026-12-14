import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  Application,
  ApplicationStatus,
  EmployerApplicationStatus
} from '../../../../core/models/application.model';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';
import { ApplicationService } from '../../../../core/services/application.service';
import { EmployerContextService } from '../../services/employer-context.service';
import { downloadBlob } from '../../../../shared/utils/download-blob';

@Component({
  selector: 'app-employer-applications',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './applications.html',
  styleUrl: '../../employer-pages.css'
})
export class EmployerApplications implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly contextService = inject(EmployerContextService);
  private readonly applicationService = inject(ApplicationService);

  readonly offers = signal<EmployerJobOffer[]>([]);
  readonly applications = signal<Application[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly success = signal('');
  readonly busyApplicationId = signal<number | null>(null);
  readonly selectedApplication = signal<Application | null>(null);
  readonly offerFilter = signal('');
  readonly searchTerm = signal('');
  readonly statusFilter = signal<ApplicationStatus | 'TODAS'>('TODAS');
  readonly downloadingCvId = signal<number | null>(null);
  readonly applicationStatuses: ApplicationStatus[] = [
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ];

  readonly filteredApplications = computed(() => {
    const offerFilter = this.offerFilter();
    const searchTerm = this.normalize(this.searchTerm());
    const statusFilter = this.statusFilter();

    return this.applications().filter(
      application => {
        const searchContent = this.normalize([
          application.workerFirstName,
          application.workerLastName,
          application.occupation,
          application.jobTitle,
          application.skillsSnapshot,
          application.experienceSnapshot,
          application.availabilitySnapshot
        ].join(' '));

        return (!offerFilter || String(application.jobOfferId) === offerFilter)
          && (statusFilter === 'TODAS' || application.status === statusFilter)
          && (!searchTerm || searchContent.includes(searchTerm));
      }
    );
  });

  ngOnInit(): void {
    this.offerFilter.set(this.route.snapshot.queryParamMap.get('offerId') ?? '');
    this.loadApplications();
  }

  loadApplications(): void {
    this.loading.set(true);
    this.error.set('');

    this.contextService.loadContext().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: context => {
        this.offers.set(context.jobOffers);
        const requests = context.jobOffers.map(offer =>
          this.applicationService.getApplicationsByJobOffer(offer.id)
        );

        this.combineLists(requests).pipe(
          takeUntilDestroyed(this.destroyRef)
        ).subscribe({
          next: applications => {
            this.applications.set(applications);
            this.loading.set(false);
          },
          error: error => {
            this.error.set(this.getErrorMessage(error));
            this.loading.set(false);
          }
        });
      },
      error: error => {
        this.error.set(this.getErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  updateStatus(
    application: Application,
    status: EmployerApplicationStatus
  ): void {
    this.actionError.set('');
    this.success.set('');
    this.busyApplicationId.set(application.id);

    this.applicationService.updateStatus(application.id, status).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: updated => {
        this.applications.update(items =>
          items.map(item => item.id === updated.id ? updated : item)
        );
        if (this.selectedApplication()?.id === updated.id) {
          this.selectedApplication.set(updated);
        }
        this.success.set(
          status === 'ACEPTADA'
            ? 'La postulación fue aceptada.'
            : 'La postulación fue rechazada.'
        );
        this.busyApplicationId.set(null);
      },
      error: error => {
        this.actionError.set(
          error instanceof HttpErrorResponse && error.status === 409
            ? 'Esta postulación ya no está pendiente o su oferta no está activa.'
            : error instanceof HttpErrorResponse && error.status === 403
              ? 'No tienes permiso para gestionar esta postulación.'
              : 'No se pudo actualizar la postulación. Inténtalo nuevamente.'
        );
        this.busyApplicationId.set(null);
      }
    });
  }

  downloadCv(application: Application): void {
    if (application.employmentType !== 'FORMAL'
        || !application.cvAvailable
        || this.downloadingCvId() !== null) {
      return;
    }

    this.actionError.set('');
    this.downloadingCvId.set(application.id);
    this.applicationService.downloadCv(application.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: blob => {
        downloadBlob(
          blob,
          application.cvFileName ?? `CV-postulacion-${application.id}.pdf`
        );
        this.downloadingCvId.set(null);
      },
      error: error => {
        this.actionError.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para descargar el CV de esta postulación.'
            : 'No se pudo descargar el CV. Inténtalo nuevamente.'
        );
        this.downloadingCvId.set(null);
      }
    });
  }

  setOfferFilter(value: string): void {
    this.offerFilter.set(value);
  }

  setSearchTerm(value: string): void {
    this.searchTerm.set(value);
  }

  setStatusFilter(value: string): void {
    if (value === 'TODAS') {
      this.statusFilter.set('TODAS');
      return;
    }

    const status = this.applicationStatuses.find(item => item === value);
    if (status) {
      this.statusFilter.set(status);
    }
  }

  getOfferTitle(offerId: number): string {
    return this.offers().find(offer => offer.id === offerId)?.title
      ?? 'Oferta laboral';
  }

  isOfferActive(offerId: number): boolean {
    return this.offers().find(offer => offer.id === offerId)?.status === 'ACTIVA';
  }

  getInitials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2)
      .map(part => part.charAt(0)).join('').toUpperCase() || 'U';
  }

  formatDate(date: string): string {
    const value = new Date(date);
    return Number.isNaN(value.getTime())
      ? 'Fecha no disponible'
      : new Intl.DateTimeFormat('es-PE', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }).format(value);
  }

  private combineLists(requests: Observable<Application[]>[]): Observable<Application[]> {
    return requests.length
      ? forkJoin(requests).pipe(map(items => items.flat()))
      : of([]);
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
      }
      if (error.status === 403) {
        return 'No tienes permiso para consultar estas postulaciones.';
      }
      if (error.status === 0) {
        return 'No se pudo establecer conexión con el servidor.';
      }
    }

    return 'No se pudieron cargar las postulaciones de tus ofertas.';
  }

  private normalize(value: string | null | undefined): string {
    return (value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
