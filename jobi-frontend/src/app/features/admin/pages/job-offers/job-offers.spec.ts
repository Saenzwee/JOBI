import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AdminJobOffers } from './job-offers';

import {
  JobOffer,
  EmploymentType
} from '../../../../core/models/job-offer.model';

import {
  JobOfferService
} from '../../../../core/services/job-offer.service';

describe('AdminJobOffers', () => {

  let component: AdminJobOffers;
  let fixture: ComponentFixture<AdminJobOffers>;

  let getJobOffers: ReturnType<typeof vi.fn>;
  let getJobOfferById: ReturnType<typeof vi.fn>;

  const formal: JobOffer = {
    id: 1,
    employerId: 10,
    companyName: 'Tecnología Apurímac',
    title: 'Desarrollador Java',
    description: 'Desarrollo de aplicaciones empresariales',
    category: 'Tecnología',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'Tiempo completo',
    salary: 1500,
    salaryType: 'MENSUAL',
    deadline: '2027-01-15',
    status: 'ACTIVA',
    publishedAt: '2026-12-14T10:00:00'
  };

  const informal: JobOffer = {
    ...formal,
    id: 2,
    employerId: 20,
    companyName: 'Servicios Andinos',
    title: 'Ayudante de construcción',
    description: 'Apoyo en trabajos de albañilería',
    category: 'Construcción',
    location: 'Andahuaylas',
    employmentType: 'INFORMAL',
    availability: 'Por horas',
    salary: 80,
    status: 'PAUSADA'
  };

  const unclassified: JobOffer = {
    ...formal,
    id: 3,
    employerId: 30,
    companyName: '',
    title: 'Asistente administrativo',
    description: 'Organización de documentos',
    category: 'Administración',
    location: 'Tamburco',
    employmentType: null,
    availability: null,
    salary: null,
    salaryType: null,
    deadline: null,
    status: 'CERRADA'
  };

  const remote: JobOffer = {
    ...formal,
    id: 4,
    employerId: 40,
    companyName: 'Soluciones Digitales',
    title: 'Analista de sistemas',
    description: 'Análisis y diseño de software',
    category: 'Tecnología',
    location: 'Abancay',
    modality: 'REMOTO',
    salary: 2500
  };

  const offers: JobOffer[] = [
    formal,
    informal,
    unclassified,
    remote
  ];

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({ status })
    );
  }

  function query(selector: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(selector);
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function rows(): HTMLTableRowElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('tbody tr')
    );
  }

  function button(label: string): HTMLButtonElement {

    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button')
    );

    const result = buttons.find(
      item => item.textContent?.trim() === label
    );

    if (!result) {
      throw new Error(`Boton no encontrado: ${label}`);
    }

    return result;
  }

  function filteredIds(): number[] {
    return component.filteredOffers().map(
      offer => offer.id
    );
  }

  beforeEach(async () => {

    getJobOffers = vi.fn().mockReturnValue(of(offers));

    getJobOfferById = vi.fn().mockReturnValue(of(formal));

    await TestBed.configureTestingModule({
      imports: [AdminJobOffers],
      providers: [
        {
          provide: JobOfferService,
          useValue: {
            getJobOffers,
            getJobOfferById
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminJobOffers);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize empty offers', () => {
    expect(component.offers()).toEqual([]);
    expect(component.filteredOffers()).toEqual([]);
  });

  it('should initialize loading state', () => {
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
  });

  it('should initialize default filters', () => {
    expect(component.searchText()).toBe('');
    expect(component.categoryFilter()).toBe('');
    expect(component.locationFilter()).toBe('');
    expect(component.statusFilter()).toBe('TODOS');
    expect(component.employmentTypeFilter()).toBe('TODOS');
  });

  it('should initialize empty categories and statuses', () => {
    expect(component.categories()).toEqual([]);
    expect(component.statuses()).toEqual([]);
  });

  it('should initialize detail state', () => {
    expect(component.selectedOffer()).toBeNull();
    expect(component.loadingOfferDetail()).toBe(false);
    expect(component.detailError()).toBe('');
  });

  // ==========================================
  // 2. CARGA DE OFERTAS
  // ==========================================

  it('should load offers on initialization', () => {

    const load = vi.spyOn(component, 'loadOffers');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(getJobOffers).toHaveBeenCalledTimes(1);
  });

  it('should populate offers', () => {

    component.loadOffers();

    expect(component.offers()).toEqual(offers);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle empty offer list', () => {

    getJobOffers.mockReturnValue(of([]));

    component.loadOffers();

    expect(component.offers()).toEqual([]);
    expect(component.filteredOffers()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous loading error', () => {

    component.error.set('Error anterior');

    component.loadOffers();

    expect(component.error()).toBe('');
  });

  it('should remain loading during pending request', () => {

    const response = new Subject<JobOffer[]>();

    getJobOffers.mockReturnValue(response);

    component.loading.set(false);
    component.loadOffers();

    expect(component.loading()).toBe(true);

    response.next(offers);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.offers()).toEqual(offers);
  });

  it('should replace previous offers after refresh', () => {

    component.offers.set(offers);

    getJobOffers.mockReturnValue(of([remote]));

    component.loadOffers();

    expect(component.offers()).toEqual([remote]);
  });

  it('should handle connection error', () => {

    getJobOffers.mockReturnValue(httpError(0));

    component.loadOffers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it.each([400, 401, 403, 404, 409, 422, 500, 503])(
    'should handle loading error %i',
    status => {

      getJobOffers.mockReturnValue(httpError(status));

      component.loadOffers();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar las ofertas laborales.'
      );
    }
  );

  it('should handle unexpected error', () => {

    getJobOffers.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.loadOffers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar las ofertas laborales.'
    );
  });

  it('should preserve existing offers after failed refresh', () => {

    component.offers.set(offers);

    getJobOffers.mockReturnValue(httpError(500));

    component.loadOffers();

    expect(component.offers()).toEqual(offers);
    expect(component.error()).not.toBe('');
  });

  it('should recover after loading failure', () => {

    getJobOffers
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(offers));

    component.loadOffers();

    expect(component.error()).not.toBe('');

    component.loadOffers();

    expect(component.error()).toBe('');
    expect(component.offers()).toEqual(offers);
    expect(component.loading()).toBe(false);
  });

  // ==========================================
  // 3. CATEGORIAS Y ESTADOS
  // ==========================================

  it('should return unique categories', () => {

    component.offers.set(offers);

    expect(component.categories()).toEqual([
      'Tecnología',
      'Construcción',
      'Administración'
    ]);
  });

  it('should return unique statuses', () => {

    component.offers.set(offers);

    expect(component.statuses()).toEqual([
      'ACTIVA',
      'PAUSADA',
      'CERRADA'
    ]);
  });

  it('should exclude empty categories', () => {

    component.offers.set([
      formal,
      { ...informal, category: '' }
    ]);

    expect(component.categories()).toEqual([
      'Tecnología'
    ]);
  });

  it('should exclude empty statuses', () => {

    component.offers.set([
      formal,
      {
        ...informal,
        status: '' as JobOffer['status']
      }
    ]);

    expect(component.statuses()).toEqual(['ACTIVA']);
  });

  it('should recalculate categories after updating offers', () => {

    component.offers.set(offers);

    expect(component.categories()).toHaveLength(3);

    component.offers.set([informal]);

    expect(component.categories()).toEqual([
      'Construcción'
    ]);
  });

  it('should recalculate statuses after updating offers', () => {

    component.offers.set(offers);

    expect(component.statuses()).toHaveLength(3);

    component.offers.set([unclassified]);

    expect(component.statuses()).toEqual(['CERRADA']);
  });

  it('should clear categories and statuses for empty list', () => {

    component.offers.set(offers);

    expect(component.categories()).toHaveLength(3);
    expect(component.statuses()).toHaveLength(3);

    component.offers.set([]);

    expect(component.categories()).toEqual([]);
    expect(component.statuses()).toEqual([]);
  });

  // ==========================================
  // 4. BUSQUEDA DE OFERTAS
  // ==========================================

  it.each([
    'Java',
    'JAVA',
    'java',
    '  java  ',
    'Desarrollador',
    'Desarrollador Java',
    'Tecnología Apurímac',
    'tecnologia apurimac',
    'APURIMAC',
    'aplicaciones empresariales',
    'empresariales'
  ])(
    'should find formal offer using %s',
    search => {

      component.offers.set(offers);
      component.setSearchText(search);

      expect(component.searchText()).toBe(search);
      expect(filteredIds()).toEqual([1]);
    }
  );

  it.each([
    'Ayudante',
    'construcción',
    'construccion',
    'CONSTRUCCION',
    'albañilería',
    'albanileria',
    'Servicios Andinos',
    'trabajos de albañilería'
  ])(
    'should find informal offer using %s',
    search => {

      component.offers.set(offers);
      component.setSearchText(search);

      expect(filteredIds()).toEqual([2]);
    }
  );

  it.each([
    'Asistente',
    'administrativo',
    'organización',
    'organizacion',
    'documentos'
  ])(
    'should find unclassified offer using %s',
    search => {

      component.offers.set(offers);
      component.setSearchText(search);

      expect(filteredIds()).toEqual([3]);
    }
  );

  it.each([
    'Analista',
    'sistemas',
    'Soluciones Digitales',
    'análisis',
    'analisis',
    'diseño de software'
  ])(
    'should find remote offer using %s',
    search => {

      component.offers.set(offers);
      component.setSearchText(search);

      expect(filteredIds()).toEqual([4]);
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should return all offers for blank search %s',
    search => {

      component.offers.set(offers);
      component.setSearchText(search);

      expect(filteredIds()).toEqual([1, 2, 3, 4]);
    }
  );

  it('should return no offers for unmatched search', () => {

    component.offers.set(offers);
    component.setSearchText('Oferta inexistente');

    expect(component.filteredOffers()).toEqual([]);
  });

  it('should search locally without additional requests', () => {

    component.offers.set(offers);
    component.setSearchText('Java');

    expect(filteredIds()).toEqual([1]);
    expect(getJobOffers).not.toHaveBeenCalled();
  });

  it('should match multiple offers', () => {

    component.offers.set(offers);
    component.setSearchText('de');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  // ==========================================
  // 5. FILTRO DE CATEGORIA
  // ==========================================

  it.each([
    ['Tecnología', [1, 4]],
    ['tecnologia', [1, 4]],
    ['TECNOLOGIA', [1, 4]],
    ['  tecnologia  ', [1, 4]],
    ['tecno', [1, 4]],
    ['Construcción', [2]],
    ['construccion', [2]],
    ['construc', [2]],
    ['Administración', [3]],
    ['administracion', [3]],
    ['admin', [3]],
    ['Inexistente', []],
    ['', [1, 2, 3, 4]],
    ['   ', [1, 2, 3, 4]]
  ] as const)(
    'should filter category %s',
    (category, expected) => {

      component.offers.set(offers);
      component.setCategoryFilter(category);

      expect(component.categoryFilter()).toBe(category);
      expect(filteredIds()).toEqual(expected);
    }
  );

  // ==========================================
  // 6. FILTRO DE UBICACION
  // ==========================================

  it.each([
    ['Abancay', [1, 4]],
    ['abancay', [1, 4]],
    ['ABANCAY', [1, 4]],
    ['  abancay  ', [1, 4]],
    ['aban', [1, 4]],
    ['Andahuaylas', [2]],
    ['andahuaylas', [2]],
    ['anda', [2]],
    ['Tamburco', [3]],
    ['tamburco', [3]],
    ['tamb', [3]],
    ['Cusco', []],
    ['', [1, 2, 3, 4]],
    ['   ', [1, 2, 3, 4]]
  ] as const)(
    'should filter location %s',
    (location, expected) => {

      component.offers.set(offers);
      component.setLocationFilter(location);

      expect(component.locationFilter()).toBe(location);
      expect(filteredIds()).toEqual(expected);
    }
  );

  it('should normalize accented locations', () => {

    component.offers.set([
      { ...formal, location: 'Apurímac' }
    ]);

    component.setLocationFilter('APURIMAC');

    expect(filteredIds()).toEqual([1]);
  });

  // ==========================================
  // 7. FILTRO DE ESTADO
  // ==========================================

  it.each([
    ['TODOS', [1, 2, 3, 4]],
    ['ACTIVA', [1, 4]],
    ['PAUSADA', [2]],
    ['CERRADA', [3]],
    ['INEXISTENTE', []],
    ['activa', []],
    ['', []]
  ] as const)(
    'should filter status %s',
    (status, expected) => {

      component.offers.set(offers);
      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe(status);
      expect(filteredIds()).toEqual(expected);
    }
  );

  // ==========================================
  // 8. FILTRO DE TIPO DE EMPLEO
  // ==========================================

  it.each([
    ['TODOS', [1, 2, 3, 4]],
    ['FORMAL', [1, 4]],
    ['INFORMAL', [2]],
    ['SIN_CLASIFICAR', [3]]
  ] as const)(
    'should filter employment type %s',
    (type, expected) => {

      component.offers.set(offers);
      component.setEmploymentTypeFilter(type);

      expect(component.employmentTypeFilter()).toBe(type);
      expect(filteredIds()).toEqual(expected);
    }
  );

  it.each([
    '',
    'INVALIDO',
    'formal',
    'informal',
    'TODOS ',
    ' FORMAL ',
    'ACTIVA',
    'PENDIENTE',
    'SIN CLASIFICAR'
  ])(
    'should reject invalid employment type %s',
    type => {

      component.setEmploymentTypeFilter('FORMAL');
      component.setEmploymentTypeFilter(type);

      expect(component.employmentTypeFilter()).toBe('FORMAL');
    }
  );

  it('should restore all employment types', () => {

    component.offers.set(offers);

    component.setEmploymentTypeFilter('INFORMAL');

    expect(filteredIds()).toEqual([2]);

    component.setEmploymentTypeFilter('TODOS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  // ==========================================
  // 9. FILTROS COMBINADOS
  // ==========================================

  it('should combine all filters successfully', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('abancay');
    component.setStatusFilter('ACTIVA');
    component.setEmploymentTypeFilter('FORMAL');

    expect(filteredIds()).toEqual([1]);
  });

  it('should exclude unmatched category', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('construccion');

    expect(filteredIds()).toEqual([]);
  });

  it('should exclude unmatched location', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('tamburco');

    expect(filteredIds()).toEqual([]);
  });

  it('should exclude unmatched status', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('abancay');
    component.setStatusFilter('CERRADA');

    expect(filteredIds()).toEqual([]);
  });

  it('should exclude unmatched employment type', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('abancay');
    component.setStatusFilter('ACTIVA');
    component.setEmploymentTypeFilter('INFORMAL');

    expect(filteredIds()).toEqual([]);
  });

  it('should combine informal employment filters', () => {

    component.offers.set(offers);

    component.setCategoryFilter('construccion');
    component.setLocationFilter('andahuaylas');
    component.setStatusFilter('PAUSADA');
    component.setEmploymentTypeFilter('INFORMAL');

    expect(filteredIds()).toEqual([2]);
  });

  it('should combine unclassified employment filters', () => {

    component.offers.set(offers);

    component.setCategoryFilter('administracion');
    component.setLocationFilter('tamburco');
    component.setStatusFilter('CERRADA');
    component.setEmploymentTypeFilter('SIN_CLASIFICAR');

    expect(filteredIds()).toEqual([3]);
  });

  it('should combine category and location filters', () => {

    component.offers.set(offers);

    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('abancay');

    expect(filteredIds()).toEqual([1, 4]);
  });

  it('should restore offers after clearing all filters', () => {

    component.offers.set(offers);

    component.setSearchText('java');
    component.setCategoryFilter('tecnologia');
    component.setLocationFilter('abancay');
    component.setStatusFilter('ACTIVA');
    component.setEmploymentTypeFilter('FORMAL');

    expect(filteredIds()).toEqual([1]);

    component.setSearchText('');
    component.setCategoryFilter('');
    component.setLocationFilter('');
    component.setStatusFilter('TODOS');
    component.setEmploymentTypeFilter('TODOS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should preserve original offers when filtering', () => {

    component.offers.set(offers);
    component.setEmploymentTypeFilter('INFORMAL');

    expect(filteredIds()).toEqual([2]);
    expect(component.offers()).toEqual(offers);
  });

  it('should recalculate filters after refreshing offers', () => {

    component.offers.set(offers);
    component.setEmploymentTypeFilter('FORMAL');

    expect(filteredIds()).toEqual([1, 4]);

    component.offers.set([informal, remote]);

    expect(filteredIds()).toEqual([4]);
  });

  // ==========================================
  // 10. CONSULTA DE DETALLE
  // ==========================================

  it('should request selected offer details', () => {

    component.viewOffer(formal);

    expect(getJobOfferById).toHaveBeenCalledWith(1);
    expect(component.selectedOffer()).toEqual(formal);
    expect(component.loadingOfferDetail()).toBe(false);
  });

  it.each(offers)(
    'should request correct offer $id',
    offer => {

      getJobOfferById.mockReturnValue(of(offer));

      component.viewOffer(offer);

      expect(getJobOfferById).toHaveBeenCalledWith(offer.id);
      expect(component.selectedOffer()).toEqual(offer);
    }
  );

  it('should display loading state during detail request', () => {

    const response = new Subject<JobOffer>();

    getJobOfferById.mockReturnValue(response);

    component.viewOffer(formal);

    expect(component.selectedOffer()).toEqual(formal);
    expect(component.loadingOfferDetail()).toBe(true);

    response.next(formal);
    response.complete();

    expect(component.loadingOfferDetail()).toBe(false);
  });

  it('should replace offer with updated details', () => {

    const updated: JobOffer = {
      ...formal,
      salary: 1800,
      description: 'Descripcion actualizada'
    };

    getJobOfferById.mockReturnValue(of(updated));

    component.viewOffer(formal);

    expect(component.selectedOffer()).toEqual(updated);
  });

  it('should clear previous detail error', () => {

    component.detailError.set('Error anterior');

    component.viewOffer(formal);

    expect(component.detailError()).toBe('');
  });

  it.each([0, 400, 401, 403, 404, 409, 500, 503])(
    'should handle detail error %i',
    status => {

      getJobOfferById.mockReturnValue(httpError(status));

      component.viewOffer(formal);

      expect(component.loadingOfferDetail()).toBe(false);

      expect(component.detailError()).toBe(
        'No se pudo consultar el detalle de la oferta.'
      );
    }
  );

  it('should handle unexpected detail error', () => {

    getJobOfferById.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.viewOffer(formal);

    expect(component.loadingOfferDetail()).toBe(false);

    expect(component.detailError()).toBe(
      'No se pudo consultar el detalle de la oferta.'
    );
  });

  it('should preserve selected offer after detail failure', () => {

    getJobOfferById.mockReturnValue(httpError(500));

    component.viewOffer(formal);

    expect(component.selectedOffer()).toEqual(formal);
  });

  it('should recover after detail failure', () => {

    getJobOfferById
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(formal));

    component.viewOffer(formal);

    expect(component.detailError()).not.toBe('');

    component.viewOffer(formal);

    expect(component.detailError()).toBe('');
    expect(component.selectedOffer()).toEqual(formal);
  });

  // ==========================================
  // 11. RESPUESTAS DESACTUALIZADAS
  // ==========================================

  it('should ignore outdated detail response', () => {

    const first = new Subject<JobOffer>();
    const second = new Subject<JobOffer>();

    getJobOfferById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewOffer(formal);
    component.viewOffer(informal);

    second.next(informal);
    second.complete();

    first.next(formal);
    first.complete();

    expect(component.selectedOffer()).toEqual(informal);
  });

  it('should ignore outdated detail error', () => {

    const first = new Subject<JobOffer>();
    const second = new Subject<JobOffer>();

    getJobOfferById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewOffer(formal);
    component.viewOffer(informal);

    second.next(informal);
    second.complete();

    first.error(new HttpErrorResponse({ status: 500 }));

    expect(component.selectedOffer()).toEqual(informal);
    expect(component.detailError()).toBe('');
  });

  it('should not reopen closed offer detail', () => {

    const response = new Subject<JobOffer>();

    getJobOfferById.mockReturnValue(response);

    component.viewOffer(formal);
    component.selectedOffer.set(null);

    response.next(formal);
    response.complete();

    expect(component.selectedOffer()).toBeNull();
    expect(component.loadingOfferDetail()).toBe(false);
  });

  it('should ignore detail error after closing modal', () => {

    const response = new Subject<JobOffer>();

    getJobOfferById.mockReturnValue(response);

    component.viewOffer(formal);
    component.selectedOffer.set(null);

    response.error(new HttpErrorResponse({ status: 404 }));

    expect(component.selectedOffer()).toBeNull();
    expect(component.detailError()).toBe('');
    expect(component.loadingOfferDetail()).toBe(false);
  });

  // ==========================================
  // 12. FORMATO DE TIPO DE EMPLEO
  // ==========================================

  it.each([
    ['FORMAL', 'Formal'],
    ['INFORMAL', 'Informal'],
    [null, 'Pendiente de clasificación']
  ] as [EmploymentType | null, string][])(
    'should format employment type %s',
    (type, expected) => {

      expect(component.formatEmploymentType(type))
        .toBe(expected);
    }
  );

  // ==========================================
  // 13. FORMATO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-14',
    '2027-01-15',
    '2024-02-29',
    '2026-12-14T10:00:00',
    '2027-01-01T12:00:00'
  ])(
    'should format valid date %s',
    date => {

      const expected = new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(date));

      expect(component.formatDate(date)).toBe(expected);
    }
  );

  it.each([null, ''])(
    'should format missing date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('No registrada');
    }
  );

  it.each([
    'invalid',
    'fecha invalida',
    '2026-99-99',
    '---'
  ])(
    'should handle invalid date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('No disponible');
    }
  );

  // ==========================================
  // 14. RENDERIZADO DEL LISTADO
  // ==========================================

  it('should render administration heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Ofertas laborales');
    expect(text('.page-eyebrow')).toBe('ADMINISTRACIÓN');
  });

  it('should render all offers in table', () => {

    fixture.detectChanges();

    expect(rows()).toHaveLength(4);

    expect(rows()[0].textContent).toContain(formal.title);
    expect(rows()[1].textContent).toContain(informal.title);
    expect(rows()[2].textContent).toContain(unclassified.title);
    expect(rows()[3].textContent).toContain(remote.title);
  });

  it('should render employer information', () => {

    fixture.detectChanges();

    expect(rows()[0].textContent)
      .toContain(formal.companyName);

    expect(rows()[0].textContent)
      .toContain('ID: 10');
  });

  it('should render fallback for missing company name', () => {

    fixture.detectChanges();

    expect(rows()[2].textContent).toContain('Empleador');
    expect(rows()[2].textContent).toContain('ID: 30');
  });

  it('should render publication date', () => {

    fixture.detectChanges();

    expect(rows()[0].textContent).toContain(
      component.formatDate(formal.publishedAt)
    );
  });

  it.each([
    [0, 'Formal'],
    [1, 'Informal'],
    [2, 'Pendiente de clasificación']
  ] as const)(
    'should render employment type in row %i',
    (index, expected) => {

      fixture.detectChanges();

      expect(rows()[index].textContent)
        .toContain(expected);
    }
  );

  it.each([
    ['activa', 'ACTIVA'],
    ['pausada', 'PAUSADA'],
    ['cerrada', 'CERRADA']
  ])(
    'should render status badge %s',
    (status, expected) => {

      fixture.detectChanges();

      expect(text(`.status-${status}`)).toBe(expected);
    }
  );

  it('should render category and location', () => {

    fixture.detectChanges();

    expect(rows()[0].textContent).toContain(formal.category);
    expect(rows()[0].textContent).toContain(formal.location);
  });

  it('should render only consultation actions', () => {

    fixture.detectChanges();

    for (const row of rows()) {

      const actions = Array.from(
        row.querySelectorAll('button')
      ).map(item => item.textContent?.trim());

      expect(actions).toEqual(['Consultar']);
    }
  });

  it('should render loading indicator', () => {

    const response = new Subject<JobOffer[]>();

    getJobOffers.mockReturnValue(response);

    fixture.detectChanges();

    expect(query('.spinner')).not.toBeNull();
    expect(button('Actualizar').disabled).toBe(true);

    response.next(offers);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();
    expect(button('Actualizar').disabled).toBe(false);
  });

  it('should render empty state', () => {

    getJobOffers.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay ofertas para mostrar');

    expect(query('table')).toBeNull();
  });

  it('should render connection error alert', () => {

    getJobOffers.mockReturnValue(httpError(0));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it('should render generic error alert', () => {

    getJobOffers.mockReturnValue(httpError(500));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No se pudieron cargar las ofertas laborales.'
    );
  });

  it('should refresh offers using HTML button', () => {

    fixture.detectChanges();

    button('Actualizar').click();

    expect(getJobOffers).toHaveBeenCalledTimes(2);
  });

  // ==========================================
  // 15. OPCIONES DE FILTRADO
  // ==========================================

  it('should render unique category options', () => {

    fixture.detectChanges();

    const select = query(
      'select[aria-label="Filtrar por categoría"]'
    ) as HTMLSelectElement;

    expect(
      Array.from(select.options).map(option => option.value)
    ).toEqual([
      '',
      'Tecnología',
      'Construcción',
      'Administración'
    ]);
  });

  it('should render unique status options', () => {

    fixture.detectChanges();

    const select = query(
      'select[aria-label="Filtrar por estado"]'
    ) as HTMLSelectElement;

    expect(
      Array.from(select.options).map(option => option.value)
    ).toEqual([
      'TODOS',
      'ACTIVA',
      'PAUSADA',
      'CERRADA'
    ]);
  });

  it('should render all employment type options', () => {

    fixture.detectChanges();

    const select = query(
      'select[aria-label="Filtrar por empleo"]'
    ) as HTMLSelectElement;

    expect(
      Array.from(select.options).map(option => option.value)
    ).toEqual([
      'TODOS',
      'FORMAL',
      'INFORMAL',
      'SIN_CLASIFICAR'
    ]);
  });

  // ==========================================
  // 16. FILTROS DESDE HTML
  // ==========================================

  it.each([
    ['Java', [1]],
    ['albanileria', [2]],
    ['documentos', [3]],
    ['analista', [4]],
    ['', [1, 2, 3, 4]],
    ['Inexistente', []]
  ] as const)(
    'should filter search input %s',
    (value, expected) => {

      fixture.detectChanges();

      const input = query(
        'input[aria-label="Buscar oferta"]'
      ) as HTMLInputElement;

      input.value = value;

      input.dispatchEvent(
        new Event('input', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.searchText()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it.each([
    ['Abancay', [1, 4]],
    ['Andahuaylas', [2]],
    ['Tamburco', [3]],
    ['Cusco', []],
    ['', [1, 2, 3, 4]]
  ] as const)(
    'should filter location input %s',
    (value, expected) => {

      fixture.detectChanges();

      const input = query(
        'input[aria-label="Filtrar por ubicación"]'
      ) as HTMLInputElement;

      input.value = value;

      input.dispatchEvent(
        new Event('input', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.locationFilter()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it.each([
    ['Tecnología', [1, 4]],
    ['Construcción', [2]],
    ['Administración', [3]],
    ['', [1, 2, 3, 4]]
  ] as const)(
    'should filter category select %s',
    (value, expected) => {

      fixture.detectChanges();

      const select = query(
        'select[aria-label="Filtrar por categoría"]'
      ) as HTMLSelectElement;

      select.value = value;

      select.dispatchEvent(
        new Event('change', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.categoryFilter()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it.each([
    ['ACTIVA', [1, 4]],
    ['PAUSADA', [2]],
    ['CERRADA', [3]],
    ['TODOS', [1, 2, 3, 4]]
  ] as const)(
    'should filter status select %s',
    (value, expected) => {

      fixture.detectChanges();

      const select = query(
        'select[aria-label="Filtrar por estado"]'
      ) as HTMLSelectElement;

      select.value = value;

      select.dispatchEvent(
        new Event('change', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.statusFilter()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it.each([
    ['FORMAL', [1, 4]],
    ['INFORMAL', [2]],
    ['SIN_CLASIFICAR', [3]],
    ['TODOS', [1, 2, 3, 4]]
  ] as const)(
    'should filter employment type select %s',
    (value, expected) => {

      fixture.detectChanges();

      const select = query(
        'select[aria-label="Filtrar por empleo"]'
      ) as HTMLSelectElement;

      select.value = value;

      select.dispatchEvent(
        new Event('change', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.employmentTypeFilter()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it('should render empty state after filtering', () => {

    fixture.detectChanges();

    component.setSearchText('Inexistente');

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay ofertas para mostrar');
  });

  // ==========================================
  // 17. MODAL DE DETALLE
  // ==========================================

  it('should open detail using consultation button', () => {

    fixture.detectChanges();

    button('Consultar').click();

    fixture.detectChanges();

    expect(getJobOfferById).toHaveBeenCalledWith(1);
    expect(text('#admin-offer-title')).toBe(formal.title);
    expect(query('.modal-card')).not.toBeNull();
  });

  it.each(offers)(
    'should consult correct offer from row $id',
    offer => {

      fixture.detectChanges();

      getJobOfferById.mockReturnValue(of(offer));

      const index = offers.findIndex(
        item => item.id === offer.id
      );

      rows()[index].querySelector('button')?.click();

      fixture.detectChanges();

      expect(getJobOfferById).toHaveBeenCalledWith(offer.id);

      expect(text('#admin-offer-title')).toBe(offer.title);
    }
  );

  it('should render complete offer details', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    const detail = text('.detail-grid');

    expect(detail).toContain('Formal');
    expect(detail).toContain(formal.status);
    expect(detail).toContain(formal.category);
    expect(detail).toContain(formal.location);
    expect(detail).toContain(formal.modality);
    expect(detail).toContain(formal.availability);
    expect(detail).toContain('1500');
    expect(detail).toContain('MENSUAL');
    expect(detail).toContain(formal.description);

    expect(detail).toContain(
      component.formatDate(formal.deadline)
    );
  });

  it('should render employer name in modal heading', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    expect(text('.modal-heading p'))
      .toContain(formal.companyName);

    expect(text('.modal-heading p'))
      .toContain('ID 10');
  });

  it('should render fallback for missing employer name', () => {

    fixture.detectChanges();

    getJobOfferById.mockReturnValue(of(unclassified));

    component.viewOffer(unclassified);

    fixture.detectChanges();

    expect(text('.modal-heading p'))
      .toContain('Empleador');
  });

  it('should render missing optional information', () => {

    fixture.detectChanges();

    getJobOfferById.mockReturnValue(of(unclassified));

    component.viewOffer(unclassified);

    fixture.detectChanges();

    const detail = text('.detail-grid');

    expect(detail).toContain('Pendiente de clasificación');
    expect(detail).toContain('No especificada');
    expect(detail).toContain('No registrada');
  });

  it('should render unspecified salary and availability', () => {

    fixture.detectChanges();

    getJobOfferById.mockReturnValue(of(unclassified));

    component.viewOffer(unclassified);

    fixture.detectChanges();

    const values = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.detail-item strong'
      )
    ).map(item => (item as Element).textContent?.trim());

    expect(
      values.filter(value => value === 'No especificada')
    ).toHaveLength(2);
  });

  it('should render zero salary without missing-value fallback', () => {

    fixture.detectChanges();

    const zeroSalary: JobOffer = {
      ...formal,
      salary: 0,
      salaryType: null
    };

    getJobOfferById.mockReturnValue(of(zeroSalary));

    component.viewOffer(zeroSalary);

    fixture.detectChanges();

    const values = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.detail-item strong'
      )
    ).map(item => (item as Element).textContent?.trim());

    expect(values).toContain('0');
  });

  it('should render loading detail state', () => {

    fixture.detectChanges();

    const response = new Subject<JobOffer>();

    getJobOfferById.mockReturnValue(response);

    component.viewOffer(formal);

    fixture.detectChanges();

    expect(text('.modal-card'))
      .toContain('Cargando detalle...');

    expect(query('.detail-grid')).toBeNull();

    response.next(formal);
    response.complete();

    fixture.detectChanges();

    expect(query('.detail-grid')).not.toBeNull();
  });

  it('should render detail error alert', () => {

    fixture.detectChanges();

    getJobOfferById.mockReturnValue(httpError(500));

    component.viewOffer(formal);

    fixture.detectChanges();

    expect(text('.modal-card .alert-error')).toBe(
      'No se pudo consultar el detalle de la oferta.'
    );

    expect(query('.detail-grid')).toBeNull();
  });

  it('should close modal using close button', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedOffer()).toBeNull();
    expect(query('.modal-card')).toBeNull();
  });

  it('should close modal by clicking backdrop', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.selectedOffer()).toBeNull();
    expect(query('.modal-card')).toBeNull();
  });

  it('should preserve modal when clicking content', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.selectedOffer()).toEqual(formal);
  });

  it('should render accessible dialog attributes', () => {

    fixture.detectChanges();

    component.viewOffer(formal);

    fixture.detectChanges();

    const dialog = query('[role="dialog"]');

    expect(dialog).not.toBeNull();

    expect(dialog?.getAttribute('aria-modal'))
      .toBe('true');

    expect(dialog?.getAttribute('aria-labelledby'))
      .toBe('admin-offer-title');
  });

});
