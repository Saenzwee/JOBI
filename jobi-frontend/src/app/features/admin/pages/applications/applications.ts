import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  Application,
  ApplicationStatus
} from '../../../../core/models/application.model';
import { ApplicationService } from '../../../../core/services/application.service';

@Component({
  selector: 'app-admin-applications',
  standalone: true,
  templateUrl: './applications.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminApplications implements OnInit {
  private readonly applicationService = inject(ApplicationService);

  readonly applications = signal<Application[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly searchText = signal('');
  readonly statusFilter = signal<ApplicationStatus | 'TODAS'>('TODAS');
  readonly selectedApplication = signal<Application | null>(null);
  readonly loadingApplicationDetail = signal(false);
  readonly detailError = signal('');

  readonly filteredApplications = computed(() => {
    const search = this.normalize(this.searchText());
    const status = this.statusFilter();
    return this.applications().filter(application => {
      const searchable = [
        application.workerFirstName,
        application.workerLastName,
        application.occupation,
        application.jobTitle,
        application.companyName
      ].join(' ');
      return (status === 'TODAS' || application.status === status)
        && (!search || this.normalize(searchable).includes(search));
    });
  });

  ngOnInit(): void {
    this.loadApplications();
  }

  loadApplications(): void {
    this.loading.set(true);
    this.error.set('');
    this.applicationService.getApplications().subscribe({
      next: applications => {
        this.applications.set(applications);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para consultar las postulaciones.'
            : 'No se pudieron cargar las postulaciones.'
        );
      }
    });
  }

  setSearchText(value: string): void {
    this.searchText.set(value);
  }

  viewApplication(application: Application): void {
    this.selectedApplication.set(application);
    this.loadingApplicationDetail.set(true);
    this.detailError.set('');
    this.applicationService.getApplicationById(application.id).subscribe({
      next: details => {
        if (this.selectedApplication()?.id === application.id) {
          this.selectedApplication.set(details);
        }
        this.loadingApplicationDetail.set(false);
      },
      error: () => {
        this.loadingApplicationDetail.set(false);
        if (this.selectedApplication()?.id === application.id) {
          this.detailError.set('No se pudo consultar el detalle de la postulación.');
        }
      }
    });
  }

  setStatusFilter(value: string): void {
    if (value === 'TODAS'
        || value === 'PENDIENTE'
        || value === 'ACEPTADA'
        || value === 'RECHAZADA'
        || value === 'CANCELADA') {
      this.statusFilter.set(value);
    }
  }

  formatDate(date: string): string {
    const value = new Date(date);
    return Number.isNaN(value.getTime())
      ? 'No disponible'
      : new Intl.DateTimeFormat('es-PE', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }).format(value);
  }

  private normalize(value: string): string {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
