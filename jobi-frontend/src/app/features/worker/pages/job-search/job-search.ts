import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';

import {
  EmploymentType,
  JobOffer,
  JobOfferSearchParams
} from '../../../../core/models/job-offer.model';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { getNameInitials } from '../../../../shared/utils/text-utils';
import { isSalaryBound } from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-job-search',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe
  ],
  templateUrl: './job-search.html',
  styleUrl: './job-search.css'
})
export class JobSearch implements OnInit {

  private readonly jobOfferService = inject(JobOfferService);

  readonly jobOffers = signal<JobOffer[]>([]);
  private readonly filterOptionOffers = signal<JobOffer[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly searchTerm = signal('');
  readonly location = signal('');
  readonly category = signal('');
  readonly employmentType =
    signal<EmploymentType | 'TODAS' | 'SIN_CLASIFICAR'>('TODAS');
  readonly modality = signal('');
  readonly availability = signal('');
  readonly minimumSalary = signal<number | string | null>(null);
  readonly maximumSalary = signal<number | string | null>(null);
  readonly salaryType = signal('');
  readonly sortOrder = signal('recent');
  private latestSearchRequest = 0;

  readonly currentPage = signal(1);
  readonly pageSize = 6;

  readonly mobileFiltersOpen = signal(false);

  readonly categories = computed(() =>
    this.getUniqueValues(
    this.filterOptionOffers().map(jobOffer => jobOffer.category)
    )
  );

  readonly locations = computed(() =>
    this.getUniqueValues(
    this.filterOptionOffers().map(jobOffer => jobOffer.location)
    )
  );

  readonly modalities = computed(() =>
    this.getUniqueValues(
    this.filterOptionOffers().map(jobOffer => jobOffer.modality)
    )
  );

  readonly availabilityOptions = computed(() =>
    this.getUniqueValues(
    this.filterOptionOffers().map(jobOffer => jobOffer.availability)
    )
  );

  readonly salaryTypes = computed(() =>
    this.getUniqueValues(
    this.filterOptionOffers().map(jobOffer => jobOffer.salaryType)
    )
  );

  readonly minimumSalaryAmount = computed(() => this.salaryBoundValue(this.minimumSalary()));
  readonly maximumSalaryAmount = computed(() => this.salaryBoundValue(this.maximumSalary()));

  readonly salaryRangeError = computed(() => {
    if (!isSalaryBound(this.minimumSalary()) || !isSalaryBound(this.maximumSalary())) {
      return 'Ingresa salarios entre 0 y 99 999 999,99, con hasta dos decimales separados por un punto.';
    }
    const min = this.minimumSalaryAmount();
    const max = this.maximumSalaryAmount();
    return min !== null && max !== null && min > max
      ? 'El salario mínimo no puede superar al salario máximo.'
      : '';
  });

  readonly textFilterError = computed(() => {
    const fields = [
      { label: 'La palabra clave', value: this.searchTerm().trim(), max: 150 },
      { label: 'La ubicación', value: this.location().trim(), max: 100 },
      { label: 'La categoría', value: this.category(), max: 100 },
      { label: 'La modalidad', value: this.modality(), max: 30 },
      { label: 'La disponibilidad', value: this.availability(), max: 100 },
      { label: 'El tipo de remuneración', value: this.salaryType(), max: 30 }
    ];
    const invalid = fields.find(field => field.value.length > field.max);
    return invalid ? `${invalid.label} no puede superar los ${invalid.max} caracteres.` : '';
  });

  private salaryBoundValue(value: number | string | null): number | null {
    return value === null || value === '' || !isSalaryBound(value) ? null : Number(value);
  }

  readonly activeFilters = computed(() => {

    return [
      this.searchTerm().trim(),
      this.location(),
      this.category(),
      this.employmentType() !== 'TODAS',
      this.modality(),
      this.availability(),
      this.salaryType(),
      (this.minimumSalaryAmount() ?? 0) > 0,
      (this.maximumSalaryAmount() ?? 0) > 0
    ].filter(Boolean).length;

  });

  readonly filteredJobOffers = computed(() => {
    const results = [...this.jobOffers()];

    switch (this.sortOrder()) {

      case 'salary-high':
        return results.sort(
          (a, b) => (b.salary ?? -1) - (a.salary ?? -1)
        );

      case 'salary-low':
        return results.sort(
          (a, b) =>
            (a.salary ?? Infinity) -
            (b.salary ?? Infinity)
        );

      case 'oldest':
        return results.sort(
          (a, b) =>
            new Date(a.publishedAt).getTime() -
            new Date(b.publishedAt).getTime()
        );

      case 'title':
        return results.sort(
          (a, b) => a.title.localeCompare(b.title, 'es')
        );

      default:
        return results.sort(
          (a, b) =>
            new Date(b.publishedAt).getTime() -
            new Date(a.publishedAt).getTime()
        );

    }

  });

  readonly totalResults = computed(
    () => this.filteredJobOffers().length
  );

  readonly totalPages = computed(() =>
    Math.max(
      1,
      Math.ceil(
        this.totalResults() / this.pageSize
      )
    )
  );

  readonly pages = computed(() =>
    Array.from(
      { length: this.totalPages() },
      (_, indice) => indice + 1
    )
  );

  readonly paginatedJobOffers = computed(() => {

    const inicio =
      (this.currentPage() - 1) * this.pageSize;

    return this.filteredJobOffers().slice(
      inicio,
      inicio + this.pageSize
    );

  });

  readonly firstResult = computed(() =>
    this.totalResults() === 0
      ? 0
      : (this.currentPage() - 1) *
        this.pageSize + 1
  );

  readonly lastResult = computed(() =>
    Math.min(
      this.currentPage() * this.pageSize,
      this.totalResults()
    )
  );

  ngOnInit(): void {
    this.loadJobOffers();
  }

  loadJobOffers(): void {
    this.searchJobOffers();
  }

  changeSearch(value: string): void {
    this.searchTerm.set(value);
    this.resetPage();
    if (!value.trim()) {
      this.searchJobOffers();
    }
  }

  changeLocation(value: string): void {
    this.location.set(value);
    this.resetPage();
    if (!value.trim()) {
      this.searchJobOffers();
    }
  }

  changeCategory(value: string): void {
    this.category.set(value);
    this.resetPage();
    this.searchJobOffers();
  }

  changeEmploymentType(value: string): void {
    if (value === 'TODAS' || value === 'SIN_CLASIFICAR'
        || value === 'FORMAL' || value === 'INFORMAL') {
      this.employmentType.set(value);
      this.resetPage();
      this.searchJobOffers();
    }
  }

  changeModality(value: string): void {
    this.modality.set(value);
    this.resetPage();
    this.searchJobOffers();
  }

  changeAvailability(value: string): void {
    this.availability.set(value);
    this.resetPage();
    this.searchJobOffers();
  }

  changeSalaryType(value: string): void {
    this.salaryType.set(value);
    this.resetPage();
    this.searchJobOffers();
  }

  changeMinimumSalary(value: number | string | null): void {
    this.minimumSalary.set(value === '' ? null : value);
    this.resetPage();
    if (this.minimumSalary() === null) {
      this.searchJobOffers();
    }
  }

  changeMaximumSalary(value: number | string | null): void {
    this.maximumSalary.set(value === '' ? null : value);
    this.resetPage();
    if (this.maximumSalary() === null) {
      this.searchJobOffers();
    }
  }

  changeSortOrder(value: string): void {
    this.sortOrder.set(value);
    this.resetPage();
  }

  searchJobOffers(): void {

    this.searchTerm.update(value => value.trim());
    this.location.update(value => value.trim());
    this.resetPage();
    this.error.set('');

    if (this.textFilterError() || this.salaryRangeError()) {
      // No enviar filtros inválidos ni aplicar respuestas pendientes a ellos.
      this.latestSearchRequest++;
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    const employmentType = this.employmentType();
    const filters: JobOfferSearchParams = {
      keyword: this.searchTerm(),
      location: this.location(),
      category: this.category(),
      modality: this.modality(),
      employmentType: employmentType === 'FORMAL'
          || employmentType === 'INFORMAL'
        ? employmentType
        : undefined,
      unclassified: employmentType === 'SIN_CLASIFICAR'
        ? true
        : undefined,
      availability: this.availability(),
      salaryType: this.salaryType(),
      minSalary: this.minimumSalaryAmount() ?? undefined,
      maxSalary: this.maximumSalaryAmount() ?? undefined
    };
    const requestId = ++this.latestSearchRequest;

    this.jobOfferService.searchJobOffers(filters).subscribe({
      next: (jobOffers) => {
        if (requestId !== this.latestSearchRequest) {
          return;
        }

        this.jobOffers.set(jobOffers);
        this.filterOptionOffers.update(currentOffers => {
          const offersById = new Map(
            [...currentOffers, ...jobOffers]
              .map(jobOffer => [jobOffer.id, jobOffer])
          );
          return [...offersById.values()];
        });
        this.loading.set(false);
      },
      error: () => {
        if (requestId !== this.latestSearchRequest) {
          return;
        }

        this.jobOffers.set([]);
        this.error.set(
          'No se pudieron cargar las ofertas laborales. Inténtalo nuevamente.'
        );
        this.loading.set(false);
      }
    });
  }

  clearFilters(): void {

    this.searchTerm.set('');
    this.location.set('');
    this.category.set('');
    this.employmentType.set('TODAS');
    this.modality.set('');
    this.availability.set('');
    this.minimumSalary.set(null);
    this.maximumSalary.set(null);
    this.salaryType.set('');
    this.sortOrder.set('recent');
    this.currentPage.set(1);
    this.searchJobOffers();

  }

  resetPage(): void {
    this.currentPage.set(1);
  }

  changePage(page: number): void {

    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);

  }

  toggleMobileFilters(): void {

    this.mobileFiltersOpen.update(
      value => !value
    );

  }

  getInitials(name: string): string {
    return getNameInitials(name || 'Empresa');
  }

  formatSalary(salary: number | null): string {

    if (salary === null || salary === undefined) {
      return 'A convenir';
    }

    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(salary);

  }

  formatEmploymentType(type: EmploymentType | null): string {
    if (type === 'FORMAL') return 'Formal';
    if (type === 'INFORMAL') return 'Informal';
    return 'Pendiente de clasificación';
  }

  formatEmploymentTypeFilter(
    type: EmploymentType | 'TODAS' | 'SIN_CLASIFICAR'
  ): string {
    if (type === 'SIN_CLASIFICAR') return 'Pendiente de clasificación';
    if (type === 'TODAS') return 'Todos los tipos';
    return this.formatEmploymentType(type);
  }

  formatLabel(
    value: string | null | undefined
  ): string {

    if (!value) {
      return 'No especificado';
    }

    return value
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/(^|\s)\S/g, letra =>
        letra.toUpperCase()
      );

  }

  summarizeDescription(description: string): string {

    if (!description) {
      return 'Consulta los detalles de esta oportunidad laboral.';
    }

    if (description.length <= 180) {
      return description;
    }

    return description.substring(0, 180).trim() + '...';

  }

  private getUniqueValues(
    valores: (string | null | undefined)[]
  ): string[] {

    return [...new Set(
      valores.filter(
        (value): value is string =>
          typeof value === 'string' &&
          value.trim().length > 0
      )
    )].sort(
      (a, b) => a.localeCompare(b, 'es')
    );

  }

}
