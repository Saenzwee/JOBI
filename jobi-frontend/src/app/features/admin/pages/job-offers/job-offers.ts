import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { EmploymentType, JobOffer } from '../../../../core/models/job-offer.model';
import { JobOfferService } from '../../../../core/services/job-offer.service';

@Component({
  selector: 'app-admin-job-offers',
  standalone: true,
  templateUrl: './job-offers.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminJobOffers implements OnInit {
  private readonly jobOfferService = inject(JobOfferService);

  readonly offers = signal<JobOffer[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly searchText = signal('');
  readonly categoryFilter = signal('');
  readonly locationFilter = signal('');
  readonly statusFilter = signal('TODOS');
  readonly employmentTypeFilter = signal('TODOS');
  readonly selectedOffer = signal<JobOffer | null>(null);
  readonly loadingOfferDetail = signal(false);
  readonly detailError = signal('');

  readonly categories = computed(() => [
    ...new Set(this.offers().map(offer => offer.category).filter(Boolean))
  ]);
  readonly statuses = computed(() => [
    ...new Set(this.offers().map(offer => offer.status).filter(Boolean))
  ]);

  readonly filteredOffers = computed(() => {
    const search = this.normalize(this.searchText());
    const category = this.normalize(this.categoryFilter());
    const location = this.normalize(this.locationFilter());
    const status = this.statusFilter();
    const employmentType = this.employmentTypeFilter();

    return this.offers().filter(offer => {
      const matchesSearch = !search || this.normalize(
        `${offer.title} ${offer.companyName} ${offer.description}`
      ).includes(search);
      const matchesCategory = !category
        || this.normalize(offer.category).includes(category);
      const matchesLocation = !location
        || this.normalize(offer.location).includes(location);
      const matchesStatus = status === 'TODOS' || offer.status === status;
      const matchesType = employmentType === 'TODOS'
        || (employmentType === 'SIN_CLASIFICAR'
          ? offer.employmentType === null
          : offer.employmentType === employmentType);
      return matchesSearch && matchesCategory && matchesLocation
        && matchesStatus && matchesType;
    });
  });

  ngOnInit(): void {
    this.loadOffers();
  }

  loadOffers(): void {
    this.loading.set(true);
    this.error.set('');
    this.jobOfferService.getJobOffers().subscribe({
      next: offers => {
        this.offers.set(offers);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 0
            ? 'No se pudo establecer conexión con el servidor.'
            : 'No se pudieron cargar las ofertas laborales.'
        );
      }
    });
  }

  setSearchText(value: string): void { this.searchText.set(value); }
  setCategoryFilter(value: string): void { this.categoryFilter.set(value); }
  setLocationFilter(value: string): void { this.locationFilter.set(value); }
  setStatusFilter(value: string): void { this.statusFilter.set(value); }

  viewOffer(offer: JobOffer): void {
    this.selectedOffer.set(offer);
    this.loadingOfferDetail.set(true);
    this.detailError.set('');
    this.jobOfferService.getJobOfferById(offer.id).subscribe({
      next: details => {
        if (this.selectedOffer()?.id === offer.id) {
          this.selectedOffer.set(details);
        }
        this.loadingOfferDetail.set(false);
      },
      error: () => {
        this.loadingOfferDetail.set(false);
        if (this.selectedOffer()?.id === offer.id) {
          this.detailError.set('No se pudo consultar el detalle de la oferta.');
        }
      }
    });
  }

  setEmploymentTypeFilter(value: string): void {
    if (value === 'TODOS' || value === 'FORMAL'
        || value === 'INFORMAL' || value === 'SIN_CLASIFICAR') {
      this.employmentTypeFilter.set(value);
    }
  }

  formatEmploymentType(type: EmploymentType | null): string {
    if (type === 'FORMAL') return 'Formal';
    if (type === 'INFORMAL') return 'Informal';
    return 'Pendiente de clasificación';
  }

  formatDate(date: string | null): string {
    if (!date) return 'No registrada';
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
