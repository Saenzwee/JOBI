import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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

import { JobSearch } from './job-search';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { JobOffer } from '../../../../core/models/job-offer.model';

describe('JobSearch', () => {

  let component: JobSearch;
  let fixture: ComponentFixture<JobSearch>;
  let searchJobOffers: ReturnType<typeof vi.fn>;

  const baseOffer: JobOffer = {
    id: 1,
    employerId: 10,
    companyName: 'Tech Apurimac',
    title: 'Desarrollador Java',
    description: 'Desarrollo de aplicaciones web',
    category: 'Tecnologia',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'TIEMPO_COMPLETO',
    salary: 1500,
    salaryType: 'MENSUAL',
    deadline: '2027-01-15',
    status: 'ACTIVA',
    publishedAt: '2026-12-14T10:00:00'
  };

  const emptyFilters = {
    keyword: '',
    location: '',
    category: '',
    modality: '',
    employmentType: undefined,
    unclassified: undefined,
    availability: '',
    salaryType: '',
    minSalary: undefined,
    maxSalary: undefined
  };

  function createOffer(
    changes: Partial<JobOffer> = {}
  ): JobOffer {
    return { ...baseOffer, ...changes };
  }

  function createOffers(quantity: number): JobOffer[] {
    return Array.from(
      { length: quantity },
      (_, index) => createOffer({
        id: index + 1,
        title: `Oferta ${index + 1}`
      })
    );
  }

  function query(selector: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(selector);
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function count(selector: string): number {
    return fixture.nativeElement
      .querySelectorAll(selector).length;
  }

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({
        status,
        error: { message: 'Error de prueba' }
      })
    );
  }

  beforeEach(async () => {

    searchJobOffers = vi.fn().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [JobSearch],
      providers: [
        provideRouter([]),
        {
          provide: JobOfferService,
          useValue: { searchJobOffers }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(JobSearch);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize empty job offers', () => {
    expect(component.jobOffers()).toEqual([]);
    expect(component.filteredJobOffers()).toEqual([]);
    expect(component.paginatedJobOffers()).toEqual([]);
  });

  it('should initialize loading state', () => {
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
  });

  it('should initialize empty text filters', () => {
    expect(component.searchTerm()).toBe('');
    expect(component.location()).toBe('');
    expect(component.category()).toBe('');
    expect(component.modality()).toBe('');
    expect(component.availability()).toBe('');
    expect(component.salaryType()).toBe('');
  });

  it('should initialize employment and salary filters', () => {
    expect(component.employmentType()).toBe('TODAS');
    expect(component.minimumSalary()).toBeNull();
    expect(component.maximumSalary()).toBeNull();
  });

  it('should initialize default sorting', () => {
    expect(component.sortOrder()).toBe('recent');
  });

  it('should initialize pagination', () => {
    expect(component.currentPage()).toBe(1);
    expect(component.pageSize).toBe(6);
    expect(component.totalPages()).toBe(1);
    expect(component.pages()).toEqual([1]);
  });

  it('should initialize mobile filters as closed', () => {
    expect(component.mobileFiltersOpen()).toBe(false);
  });

  it('should initialize without active filters', () => {
    expect(component.activeFilters()).toBe(0);
  });

  it('should initialize empty filter options', () => {
    expect(component.categories()).toEqual([]);
    expect(component.locations()).toEqual([]);
    expect(component.modalities()).toEqual([]);
    expect(component.availabilityOptions()).toEqual([]);
    expect(component.salaryTypes()).toEqual([]);
  });

  // ==========================================
  // 2. INICIALIZACION Y CARGA
  // ==========================================

  it('should load offers during initialization', () => {

    const load = vi.spyOn(component, 'loadJobOffers');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(searchJobOffers).toHaveBeenCalledTimes(1);
  });

  it('should delegate loading to search', () => {

    const search = vi.spyOn(component, 'searchJobOffers');

    component.loadJobOffers();

    expect(search).toHaveBeenCalledTimes(1);
  });

  it('should send default filters', () => {

    component.loadJobOffers();

    expect(searchJobOffers).toHaveBeenCalledWith(
      emptyFilters
    );
  });

  it('should populate available offers', () => {

    searchJobOffers.mockReturnValue(
      of([createOffer()])
    );

    component.loadJobOffers();

    expect(component.jobOffers()).toEqual([baseOffer]);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle an empty response', () => {

    component.loadJobOffers();

    expect(component.jobOffers()).toEqual([]);
    expect(component.totalResults()).toBe(0);
    expect(component.loading()).toBe(false);
  });

  it('should remain loading while request is pending', () => {

    const response = new Subject<JobOffer[]>();

    searchJobOffers.mockReturnValue(response);

    component.loading.set(false);
    component.error.set('Error anterior');

    component.searchJobOffers();

    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');

    response.next([baseOffer]);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.jobOffers()).toEqual([baseOffer]);
  });

  it('should reset page when searching', () => {

    component.currentPage.set(3);

    component.searchJobOffers();

    expect(component.currentPage()).toBe(1);
  });

  // ==========================================
  // 3. BUSQUEDA POR PALABRAS CLAVE
  // ==========================================

  it.each([
    'Java',
    'Angular',
    'Desarrollador',
    'Tech Apurimac',
    '  backend  '
  ])(
    'should update search term %s without immediate request',
    value => {

      component.currentPage.set(3);

      component.changeSearch(value);

      expect(component.searchTerm()).toBe(value);
      expect(component.currentPage()).toBe(1);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should search immediately for empty keyword %s',
    value => {

      component.changeSearch(value);

      expect(component.searchTerm()).toBe('');

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ keyword: '' })
      );
    }
  );

  it('should trim keyword before sending request', () => {

    component.changeSearch('  Desarrollador Java  ');

    component.searchJobOffers();

    expect(component.searchTerm())
      .toBe('Desarrollador Java');

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        keyword: 'Desarrollador Java'
      })
    );
  });

  // ==========================================
  // 4. FILTRO DE UBICACION
  // ==========================================

  it.each([
    'Abancay',
    'Tamburco',
    'Andahuaylas',
    'Cusco',
    '  Lima  '
  ])(
    'should update location %s without immediate request',
    value => {

      component.currentPage.set(2);

      component.changeLocation(value);

      expect(component.location()).toBe(value);
      expect(component.currentPage()).toBe(1);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it.each(['', ' ', '\t', '\n'])(
    'should search immediately for empty location %s',
    value => {

      component.changeLocation(value);

      expect(component.location()).toBe('');

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ location: '' })
      );
    }
  );

  it('should trim location before sending request', () => {

    component.changeLocation('  Abancay  ');

    component.searchJobOffers();

    expect(component.location()).toBe('Abancay');

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        location: 'Abancay'
      })
    );
  });

  // ==========================================
  // 5. FILTROS DE CATEGORIA
  // ==========================================

  it.each([
    '',
    'Tecnologia',
    'Educacion',
    'Construccion',
    'Comercio'
  ])(
    'should search by category %s',
    category => {

      component.currentPage.set(3);

      component.changeCategory(category);

      expect(component.category()).toBe(category);
      expect(component.currentPage()).toBe(1);

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ category })
      );
    }
  );

  // ==========================================
  // 6. TIPO DE EMPLEO
  // ==========================================

  it.each([
    ['FORMAL', 'FORMAL', undefined],
    ['INFORMAL', 'INFORMAL', undefined],
    ['TODAS', undefined, undefined],
    ['SIN_CLASIFICAR', undefined, true]
  ] as const)(
    'should map employment filter %s',
    (value, employmentType, unclassified) => {

      component.currentPage.set(3);

      component.changeEmploymentType(value);

      expect(component.employmentType()).toBe(value);
      expect(component.currentPage()).toBe(1);

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({
          employmentType,
          unclassified
        })
      );
    }
  );

  it.each([
    '',
    'formal',
    'informal',
    'INVALIDO',
    'TEMPORAL',
    ' FORMAL '
  ])(
    'should reject invalid employment filter %s',
    value => {

      component.employmentType.set('FORMAL');
      component.currentPage.set(2);

      component.changeEmploymentType(value);

      expect(component.employmentType()).toBe('FORMAL');
      expect(component.currentPage()).toBe(2);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  // ==========================================
  // 7. MODALIDAD DE TRABAJO
  // ==========================================

  it.each([
    '',
    'PRESENCIAL',
    'REMOTO',
    'HIBRIDO'
  ])(
    'should search by modality %s',
    modality => {

      component.currentPage.set(3);

      component.changeModality(modality);

      expect(component.modality()).toBe(modality);
      expect(component.currentPage()).toBe(1);

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ modality })
      );
    }
  );

  // ==========================================
  // 8. DISPONIBILIDAD LABORAL
  // ==========================================

  it.each([
    '',
    'TIEMPO_COMPLETO',
    'MEDIO_TIEMPO',
    'POR_HORAS',
    'INMEDIATA'
  ])(
    'should search by availability %s',
    availability => {

      component.currentPage.set(2);

      component.changeAvailability(availability);

      expect(component.availability()).toBe(availability);
      expect(component.currentPage()).toBe(1);

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ availability })
      );
    }
  );

  // ==========================================
  // 9. TIPO DE REMUNERACION
  // ==========================================

  it.each([
    '',
    'MENSUAL',
    'SEMANAL',
    'DIARIO',
    'POR_HORA',
    'POR_SERVICIO'
  ])(
    'should search by salary type %s',
    salaryType => {

      component.currentPage.set(2);

      component.changeSalaryType(salaryType);

      expect(component.salaryType()).toBe(salaryType);
      expect(component.currentPage()).toBe(1);

      expect(searchJobOffers).toHaveBeenCalledWith(
        expect.objectContaining({ salaryType })
      );
    }
  );

  // ==========================================
  // 10. SALARIO MINIMO
  // ==========================================

  it.each([
    [0, 0],
    [100, 100],
    [1500, 1500],
    [1500.50, 1500.50],
    [-1, -1],
    [-500, -500]
  ])(
    'should retain the entered minimum salary %s',
    (value, expected) => {

      component.currentPage.set(3);

      component.changeMinimumSalary(value);

      expect(component.minimumSalary()).toBe(expected);
      expect(component.currentPage()).toBe(1);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it('should clear minimum salary and search immediately', () => {

    component.minimumSalary.set(1500);
    component.currentPage.set(2);

    component.changeMinimumSalary(null);

    expect(component.minimumSalary()).toBeNull();
    expect(component.currentPage()).toBe(1);

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        minSalary: undefined
      })
    );
  });

  // ==========================================
  // 11. SALARIO MAXIMO
  // ==========================================

  it.each([
    [0, 0],
    [1000, 1000],
    [5000, 5000],
    [5000.75, 5000.75],
    [-1, -1],
    [-1000, -1000]
  ])(
    'should retain the entered maximum salary %s',
    (value, expected) => {

      component.currentPage.set(3);

      component.changeMaximumSalary(value);

      expect(component.maximumSalary()).toBe(expected);
      expect(component.currentPage()).toBe(1);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it('should clear maximum salary and search immediately', () => {

    component.maximumSalary.set(5000);

    component.changeMaximumSalary(null);

    expect(component.maximumSalary()).toBeNull();

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        maxSalary: undefined
      })
    );
  });

  it('should send both salary bounds', () => {

    component.changeMinimumSalary(1000);
    component.changeMaximumSalary(5000);

    component.searchJobOffers();

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        minSalary: 1000,
        maxSalary: 5000
      })
    );
  });

  it('should preserve zero salary bounds', () => {

    component.changeMinimumSalary(0);
    component.changeMaximumSalary(0);

    component.searchJobOffers();

    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        minSalary: 0,
        maxSalary: 0
      })
    );
  });

  it.each([-1, Infinity, NaN, '1e3', '100.001', '100000000', ' 100', '100 ', '100,50', 'abc'])(
    'should block invalid salary values in both bounds %s', value => {
      component.changeMinimumSalary(value);
      component.searchJobOffers();
      expect(component.salaryRangeError()).not.toBe('');
      expect(searchJobOffers).not.toHaveBeenCalled();
      component.minimumSalary.set(null);
      component.changeMaximumSalary(value);
      component.searchJobOffers();
      expect(component.salaryRangeError()).not.toBe('');
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it('should prevent inverted salary ranges and allow a correction', () => {
    component.changeMinimumSalary('5000.00');
    component.changeMaximumSalary('1000.00');
    component.searchJobOffers();
    expect(component.salaryRangeError()).toContain('mínimo no puede superar');
    expect(searchJobOffers).not.toHaveBeenCalled();
    component.changeMaximumSalary('5000.50');
    component.searchJobOffers();
    expect(component.salaryRangeError()).toBe('');
    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({ minSalary: 5000, maxSalary: 5000.5 })
    );
  });

  it('should accept equal limits and zero expressed as text', () => {
    component.changeMinimumSalary('0.00');
    component.changeMaximumSalary('0');
    component.searchJobOffers();
    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({ minSalary: 0, maxSalary: 0 })
    );
  });

  it.each([
    { field: 'searchTerm', max: 150 },
    { field: 'location', max: 100 },
    { field: 'category', max: 100 },
    { field: 'modality', max: 30 },
    { field: 'availability', max: 100 },
    { field: 'salaryType', max: 30 }
  ] as const)('should reject oversized search filter $field', ({ field, max }) => {
    component[field].set('a'.repeat(max + 1));
    component.searchJobOffers();
    expect(component.textFilterError()).toContain(String(max));
    expect(searchJobOffers).not.toHaveBeenCalled();
    component[field].set('a'.repeat(max));
    component.searchJobOffers();
    expect(component.textFilterError()).toBe('');
    expect(searchJobOffers).toHaveBeenCalledTimes(1);
  });

  // ==========================================
  // 12. COMBINACION DE FILTROS
  // ==========================================

  it('should send all selected filters together', () => {

    component.searchTerm.set('  Java  ');
    component.location.set('  Abancay  ');
    component.category.set('Tecnologia');
    component.modality.set('PRESENCIAL');
    component.employmentType.set('FORMAL');
    component.availability.set('TIEMPO_COMPLETO');
    component.salaryType.set('MENSUAL');
    component.minimumSalary.set(1000);
    component.maximumSalary.set(5000);

    component.searchJobOffers();

    expect(searchJobOffers).toHaveBeenCalledWith({
      keyword: 'Java',
      location: 'Abancay',
      category: 'Tecnologia',
      modality: 'PRESENCIAL',
      employmentType: 'FORMAL',
      unclassified: undefined,
      availability: 'TIEMPO_COMPLETO',
      salaryType: 'MENSUAL',
      minSalary: 1000,
      maxSalary: 5000
    });
  });

  it('should count all nine active filters', () => {

    component.searchTerm.set('Java');
    component.location.set('Abancay');
    component.category.set('Tecnologia');
    component.modality.set('PRESENCIAL');
    component.employmentType.set('FORMAL');
    component.availability.set('TIEMPO_COMPLETO');
    component.salaryType.set('MENSUAL');
    component.minimumSalary.set(1000);
    component.maximumSalary.set(5000);

    expect(component.activeFilters()).toBe(9);
  });

  it.each([
    'FORMAL',
    'INFORMAL',
    'SIN_CLASIFICAR'
  ] as const)(
    'should count employment filter %s',
    employmentType => {

      component.employmentType.set(employmentType);

      expect(component.activeFilters()).toBe(1);
    }
  );

  it('should ignore whitespace-only search term', () => {

    component.searchTerm.set('   ');

    expect(component.activeFilters()).toBe(0);
  });

  it('should ignore zero salary bounds in filter count', () => {

    component.minimumSalary.set(0);
    component.maximumSalary.set(0);

    expect(component.activeFilters()).toBe(0);
  });

  it('should count positive salary bounds independently', () => {

    component.minimumSalary.set(1000);

    expect(component.activeFilters()).toBe(1);

    component.maximumSalary.set(5000);

    expect(component.activeFilters()).toBe(2);

    component.minimumSalary.set(null);

    expect(component.activeFilters()).toBe(1);
  });

  it('should not count sorting as an active filter', () => {

    component.changeSortOrder('salary-high');

    expect(component.activeFilters()).toBe(0);
  });

  // ==========================================
  // 13. OPCIONES DINAMICAS DE FILTROS
  // ==========================================

  it('should extract unique sorted categories', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({ id: 1, category: 'Tecnologia' }),
      createOffer({ id: 2, category: 'Comercio' }),
      createOffer({ id: 3, category: 'Educacion' }),
      createOffer({ id: 4, category: 'Tecnologia' }),
      createOffer({ id: 5, category: '' }),
      createOffer({ id: 6, category: '   ' })
    ]));

    component.loadJobOffers();

    expect(component.categories()).toEqual([
      'Comercio',
      'Educacion',
      'Tecnologia'
    ]);
  });

  it('should extract unique sorted locations', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({ id: 1, location: 'Tamburco' }),
      createOffer({ id: 2, location: 'Abancay' }),
      createOffer({ id: 3, location: 'Cusco' }),
      createOffer({ id: 4, location: 'Abancay' }),
      createOffer({ id: 5, location: '' })
    ]));

    component.loadJobOffers();

    expect(component.locations()).toEqual([
      'Abancay',
      'Cusco',
      'Tamburco'
    ]);
  });

  it('should extract unique modalities', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({ id: 1, modality: 'REMOTO' }),
      createOffer({ id: 2, modality: 'PRESENCIAL' }),
      createOffer({ id: 3, modality: 'REMOTO' })
    ]));

    component.loadJobOffers();

    expect(component.modalities()).toEqual([
      'PRESENCIAL',
      'REMOTO'
    ]);
  });

  it('should exclude null and blank availability options', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({
        id: 1,
        availability: 'TIEMPO_COMPLETO'
      }),
      createOffer({
        id: 2,
        availability: 'MEDIO_TIEMPO'
      }),
      createOffer({ id: 3, availability: null }),
      createOffer({ id: 4, availability: '' }),
      createOffer({ id: 5, availability: '   ' })
    ]));

    component.loadJobOffers();

    expect(component.availabilityOptions()).toEqual([
      'MEDIO_TIEMPO',
      'TIEMPO_COMPLETO'
    ]);
  });

  it('should exclude null salary types and duplicates', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({ id: 1, salaryType: 'MENSUAL' }),
      createOffer({ id: 2, salaryType: 'DIARIO' }),
      createOffer({ id: 3, salaryType: null }),
      createOffer({ id: 4, salaryType: 'MENSUAL' })
    ]));

    component.loadJobOffers();

    expect(component.salaryTypes()).toEqual([
      'DIARIO',
      'MENSUAL'
    ]);
  });

  it('should preserve filter options after a narrower search', () => {

    searchJobOffers.mockReturnValueOnce(of([
      createOffer({ id: 1, category: 'Tecnologia' }),
      createOffer({ id: 2, category: 'Educacion' })
    ]));

    component.loadJobOffers();

    searchJobOffers.mockReturnValueOnce(of([
      createOffer({ id: 1, category: 'Tecnologia' })
    ]));

    component.changeCategory('Tecnologia');

    expect(component.jobOffers()).toHaveLength(1);

    expect(component.categories()).toEqual([
      'Educacion',
      'Tecnologia'
    ]);
  });

  it('should update cached filter options for existing offer ID', () => {

    searchJobOffers.mockReturnValueOnce(of([
      createOffer({ id: 1, category: 'Tecnologia' })
    ]));

    component.loadJobOffers();

    searchJobOffers.mockReturnValueOnce(of([
      createOffer({ id: 1, category: 'Educacion' })
    ]));

    component.searchJobOffers();

    expect(component.categories()).toEqual([
      'Educacion'
    ]);
  });

  it('should preserve options after an empty search', () => {

    searchJobOffers.mockReturnValueOnce(of([
      createOffer({ category: 'Tecnologia' })
    ]));

    component.loadJobOffers();
    component.searchJobOffers();

    expect(component.jobOffers()).toEqual([]);
    expect(component.categories()).toEqual([
      'Tecnologia'
    ]);
  });

  // ==========================================
  // 14. ORDENAMIENTO
  // ==========================================

  it.each([
    'recent',
    'recientes',
    'oldest',
    'salary-high',
    'salary-low',
    'title'
  ])(
    'should update sorting %s without backend request',
    order => {

      component.currentPage.set(3);

      component.changeSortOrder(order);

      expect(component.sortOrder()).toBe(order);
      expect(component.currentPage()).toBe(1);
      expect(searchJobOffers).not.toHaveBeenCalled();
    }
  );

  it.each([
    'recent',
    'recientes',
    'unknown'
  ])(
    'should sort newest offers first for %s',
    order => {

      component.jobOffers.set([
        createOffer({
          id: 1,
          publishedAt: '2026-12-01T10:00:00'
        }),
        createOffer({
          id: 2,
          publishedAt: '2026-12-14T10:00:00'
        }),
        createOffer({
          id: 3,
          publishedAt: '2026-12-10T10:00:00'
        })
      ]);

      component.changeSortOrder(order);

      expect(component.filteredJobOffers().map(o => o.id))
        .toEqual([2, 3, 1]);
    }
  );

  it('should sort oldest offers first', () => {

    component.jobOffers.set([
      createOffer({
        id: 1,
        publishedAt: '2026-12-14T10:00:00'
      }),
      createOffer({
        id: 2,
        publishedAt: '2026-12-01T10:00:00'
      }),
      createOffer({
        id: 3,
        publishedAt: '2026-12-10T10:00:00'
      })
    ]);

    component.changeSortOrder('oldest');

    expect(component.filteredJobOffers().map(o => o.id))
      .toEqual([2, 3, 1]);
  });

  it('should sort salaries descending with null values last', () => {

    component.jobOffers.set([
      createOffer({ id: 1, salary: 1000 }),
      createOffer({ id: 2, salary: null }),
      createOffer({ id: 3, salary: 5000 }),
      createOffer({ id: 4, salary: 2500 }),
      createOffer({ id: 5, salary: 0 })
    ]);

    component.changeSortOrder('salary-high');

    expect(component.filteredJobOffers().map(o => o.id))
      .toEqual([3, 4, 1, 5, 2]);
  });

  it('should sort salaries ascending with null values last', () => {

    component.jobOffers.set([
      createOffer({ id: 1, salary: 5000 }),
      createOffer({ id: 2, salary: null }),
      createOffer({ id: 3, salary: 1000 }),
      createOffer({ id: 4, salary: 2500 }),
      createOffer({ id: 5, salary: 0 })
    ]);

    component.changeSortOrder('salary-low');

    expect(component.filteredJobOffers().map(o => o.id))
      .toEqual([5, 3, 4, 1, 2]);
  });

  it.each(['salary-high', 'salary-low'])(
    'should handle multiple null salaries for %s',
    order => {

      component.jobOffers.set([
        createOffer({ id: 1, salary: null }),
        createOffer({ id: 2, salary: null }),
        createOffer({ id: 3, salary: 1500 })
      ]);

      component.changeSortOrder(order);

      expect(component.filteredJobOffers().map(o => o.id))
        .toEqual([3, 1, 2]);
    }
  );

  it('should sort titles alphabetically', () => {

    component.jobOffers.set([
      createOffer({ id: 1, title: 'Vendedor' }),
      createOffer({ id: 2, title: 'Analista' }),
      createOffer({ id: 3, title: 'Desarrollador' })
    ]);

    component.changeSortOrder('title');

    expect(component.filteredJobOffers().map(o => o.id))
      .toEqual([2, 3, 1]);
  });

  it('should not mutate original offers during sorting', () => {

    component.jobOffers.set([
      createOffer({ id: 1, salary: 1000 }),
      createOffer({ id: 2, salary: 5000 })
    ]);

    component.changeSortOrder('salary-high');

    expect(component.filteredJobOffers().map(o => o.id))
      .toEqual([2, 1]);

    expect(component.jobOffers().map(o => o.id))
      .toEqual([1, 2]);
  });

  // ==========================================
  // 15. PAGINACION
  // ==========================================

  it.each([
    [0, 1],
    [1, 1],
    [5, 1],
    [6, 1],
    [7, 2],
    [12, 2],
    [13, 3],
    [18, 3],
    [19, 4],
    [60, 10]
  ])(
    'should calculate pages for %i offers',
    (quantity, expectedPages) => {

      component.jobOffers.set(createOffers(quantity));

      expect(component.totalResults()).toBe(quantity);
      expect(component.totalPages()).toBe(expectedPages);

      expect(component.pages()).toEqual(
        Array.from(
          { length: expectedPages },
          (_, index) => index + 1
        )
      );
    }
  );

  it('should display zero result bounds for empty offers', () => {

    expect(component.firstResult()).toBe(0);
    expect(component.lastResult()).toBe(0);
  });

  it.each([
    [1, 1, 6, 6],
    [2, 7, 12, 6],
    [3, 13, 14, 2]
  ])(
    'should calculate result bounds for page %i',
    (page, first, last, quantity) => {

      component.jobOffers.set(createOffers(14));

      component.changePage(page);

      expect(component.currentPage()).toBe(page);
      expect(component.firstResult()).toBe(first);
      expect(component.lastResult()).toBe(last);

      expect(component.paginatedJobOffers())
        .toHaveLength(quantity);
    }
  );

  it('should return correct records for second page', () => {

    component.jobOffers.set(createOffers(14));

    component.changePage(2);

    expect(component.paginatedJobOffers().map(o => o.id))
      .toEqual([7, 8, 9, 10, 11, 12]);
  });

  it('should return correct records for last page', () => {

    component.jobOffers.set(createOffers(14));

    component.changePage(3);

    expect(component.paginatedJobOffers().map(o => o.id))
      .toEqual([13, 14]);
  });

  it.each([-100, -1, 0, 4, 10, 100])(
    'should reject out-of-range page %i',
    page => {

      component.jobOffers.set(createOffers(14));
      component.currentPage.set(2);

      component.changePage(page);

      expect(component.currentPage()).toBe(2);
    }
  );

  it('should reset pagination to first page', () => {

    component.currentPage.set(3);

    component.resetPage();

    expect(component.currentPage()).toBe(1);
  });

  it('should change pages without backend request', () => {

    component.jobOffers.set(createOffers(12));

    component.changePage(2);

    expect(searchJobOffers).not.toHaveBeenCalled();
  });

  // ==========================================
  // 16. FILTROS MOVILES
  // ==========================================

  it('should open mobile filters', () => {

    component.toggleMobileFilters();

    expect(component.mobileFiltersOpen()).toBe(true);
  });

  it('should close mobile filters', () => {

    component.mobileFiltersOpen.set(true);

    component.toggleMobileFilters();

    expect(component.mobileFiltersOpen()).toBe(false);
  });

  it('should alternate mobile filter visibility', () => {

    for (let index = 0; index < 4; index++) {
      component.toggleMobileFilters();
    }

    expect(component.mobileFiltersOpen()).toBe(false);
  });

  // ==========================================
  // 17. RESTABLECIMIENTO DE FILTROS
  // ==========================================

  it('should clear all selected filters', () => {

    component.searchTerm.set('Java');
    component.location.set('Abancay');
    component.category.set('Tecnologia');
    component.employmentType.set('FORMAL');
    component.modality.set('PRESENCIAL');
    component.availability.set('TIEMPO_COMPLETO');
    component.minimumSalary.set(1000);
    component.maximumSalary.set(5000);
    component.salaryType.set('MENSUAL');
    component.sortOrder.set('salary-high');
    component.currentPage.set(3);

    component.clearFilters();

    expect(component.searchTerm()).toBe('');
    expect(component.location()).toBe('');
    expect(component.category()).toBe('');
    expect(component.employmentType()).toBe('TODAS');
    expect(component.modality()).toBe('');
    expect(component.availability()).toBe('');
    expect(component.minimumSalary()).toBeNull();
    expect(component.maximumSalary()).toBeNull();
    expect(component.salaryType()).toBe('');
    expect(component.sortOrder()).toBe('recent');
    expect(component.currentPage()).toBe(1);
    expect(component.activeFilters()).toBe(0);
  });

  it('should perform one request after clearing filters', () => {

    component.clearFilters();

    expect(searchJobOffers).toHaveBeenCalledTimes(1);

    expect(searchJobOffers).toHaveBeenCalledWith(
      emptyFilters
    );
  });

  it('should preserve mobile filter visibility when clearing', () => {

    component.mobileFiltersOpen.set(true);

    component.clearFilters();

    expect(component.mobileFiltersOpen()).toBe(true);
  });

  // ==========================================
  // 18. GESTION DE ERRORES
  // ==========================================

  it.each([
    0,
    400,
    401,
    403,
    404,
    409,
    422,
    429,
    500,
    503
  ])(
    'should handle HTTP error %i',
    status => {

      component.jobOffers.set([baseOffer]);

      searchJobOffers.mockReturnValue(httpError(status));

      component.searchJobOffers();

      expect(component.jobOffers()).toEqual([]);
      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar las ofertas laborales. Inténtalo nuevamente.'
      );
    }
  );

  it('should handle unexpected non-HTTP errors', () => {

    searchJobOffers.mockReturnValue(
      throwError(() => new Error('Error inesperado'))
    );

    component.searchJobOffers();

    expect(component.loading()).toBe(false);
    expect(component.jobOffers()).toEqual([]);
    expect(component.error()).not.toBe('');
  });

  it('should recover after a failed search', () => {

    searchJobOffers.mockReturnValueOnce(httpError(500));

    component.searchJobOffers();

    expect(component.error()).not.toBe('');

    searchJobOffers.mockReturnValueOnce(of([baseOffer]));

    component.loadJobOffers();

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);
    expect(component.jobOffers()).toEqual([baseOffer]);
  });

  it('should preserve cached options after an error', () => {

    searchJobOffers.mockReturnValueOnce(of([baseOffer]));

    component.loadJobOffers();

    searchJobOffers.mockReturnValueOnce(httpError(500));

    component.searchJobOffers();

    expect(component.jobOffers()).toEqual([]);
    expect(component.categories()).toEqual([
      'Tecnologia'
    ]);
  });

  // ==========================================
  // 19. SOLICITUDES SUPERPUESTAS
  // ==========================================

  it('should ignore an outdated successful response', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    second.next([createOffer({ id: 2 })]);
    second.complete();

    first.next([createOffer({ id: 1 })]);
    first.complete();

    expect(component.jobOffers().map(o => o.id))
      .toEqual([2]);

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should ignore outdated responses while latest request is pending', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    first.next([createOffer({ id: 1 })]);
    first.complete();

    expect(component.jobOffers()).toEqual([]);
    expect(component.loading()).toBe(true);

    second.next([createOffer({ id: 2 })]);
    second.complete();

    expect(component.jobOffers().map(o => o.id))
      .toEqual([2]);

    expect(component.loading()).toBe(false);
  });

  it('should ignore an outdated failed response', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    second.next([createOffer({ id: 2 })]);
    second.complete();

    first.error(new HttpErrorResponse({ status: 500 }));

    expect(component.jobOffers().map(o => o.id))
      .toEqual([2]);

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);
  });

  it('should ignore outdated errors while latest request is pending', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    first.error(new HttpErrorResponse({ status: 500 }));

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(true);

    second.next([baseOffer]);
    second.complete();

    expect(component.loading()).toBe(false);
    expect(component.jobOffers()).toEqual([baseOffer]);
  });

  it('should preserve latest error after outdated success', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    second.error(new HttpErrorResponse({ status: 500 }));

    first.next([baseOffer]);
    first.complete();

    expect(component.jobOffers()).toEqual([]);
    expect(component.error()).not.toBe('');
    expect(component.loading()).toBe(false);
  });

  it('should exclude outdated responses from cached filter options', () => {

    const first = new Subject<JobOffer[]>();
    const second = new Subject<JobOffer[]>();

    searchJobOffers
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.searchJobOffers();
    component.searchJobOffers();

    second.next([
      createOffer({ id: 2, category: 'Educacion' })
    ]);
    second.complete();

    first.next([
      createOffer({ id: 1, category: 'Tecnologia' })
    ]);
    first.complete();

    expect(component.categories()).toEqual([
      'Educacion'
    ]);
  });

  // ==========================================
  // 20. INICIALES DE EMPRESAS
  // ==========================================

  it.each([
    ['Tech Apurimac', 'TA'],
    ['tech apurimac', 'TA'],
    ['JOBI', 'J'],
    ['Empresa de Software', 'ED'],
    ['  Tech   Apurimac  ', 'TA'],
    ['Tech\tApurimac', 'TA'],
    ['Tech\nApurimac', 'TA'],
    ['Ángel Ñahui', 'ÁÑ'],
    ['A B C D', 'AB'],
    ['A', 'A'],
    ['', 'E'],
    ['   ', '']
  ])(
    'should calculate initials for %s',
    (name, expected) => {

      expect(component.getInitials(name)).toBe(expected);
    }
  );

  // ==========================================
  // 21. FORMATO DE REMUNERACIONES
  // ==========================================

  it('should display negotiable salary for null', () => {

    expect(component.formatSalary(null))
      .toBe('A convenir');
  });

  it('should display negotiable salary for undefined', () => {

    expect(
      component.formatSalary(
        undefined as unknown as number
      )
    ).toBe('A convenir');
  });

  it.each([
    0,
    0.01,
    100,
    1500,
    1500.50,
    2500.75,
    100000,
    1500.999
  ])(
    'should format salary %s in Peruvian currency',
    salary => {

      const expected = new Intl.NumberFormat('es-PE', {
        style: 'currency',
        currency: 'PEN',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(salary);

      expect(component.formatSalary(salary))
        .toBe(expected);
    }
  );

  // ==========================================
  // 22. FORMATO DE TIPOS DE EMPLEO
  // ==========================================

  it.each([
    ['FORMAL', 'Formal'],
    ['INFORMAL', 'Informal'],
    [null, 'Pendiente de clasificación']
  ] as const)(
    'should format employment type %s',
    (type, expected) => {

      expect(component.formatEmploymentType(type))
        .toBe(expected);
    }
  );

  it.each([
    ['FORMAL', 'Formal'],
    ['INFORMAL', 'Informal'],
    ['TODAS', 'Todos los tipos'],
    ['SIN_CLASIFICAR', 'Pendiente de clasificación']
  ] as const)(
    'should format employment filter %s',
    (type, expected) => {

      expect(component.formatEmploymentTypeFilter(type))
        .toBe(expected);
    }
  );

  // ==========================================
  // 23. FORMATO DE ETIQUETAS
  // ==========================================

  it.each([
    ['PRESENCIAL', 'Presencial'],
    ['REMOTO', 'Remoto'],
    ['TIEMPO_COMPLETO', 'Tiempo Completo'],
    ['MEDIO_TIEMPO', 'Medio Tiempo'],
    ['POR_HORAS', 'Por Horas'],
    ['POR_SERVICIO', 'Por Servicio'],
    ['MENSUAL', 'Mensual'],
    ['tEcNoLoGiA', 'Tecnologia'],
    ['DESARROLLO_DE_SOFTWARE', 'Desarrollo De Software'],
    ['EDUCACIÓN', 'Educación'],
    ['0', '0'],
    ['', 'No especificado'],
    [null, 'No especificado'],
    [undefined, 'No especificado']
  ] as const)(
    'should format label %s',
    (value, expected) => {

      expect(component.formatLabel(value))
        .toBe(expected);
    }
  );

  // ==========================================
  // 24. RESUMEN DE DESCRIPCIONES
  // ==========================================

  it('should display fallback for empty description', () => {

    expect(component.summarizeDescription('')).toBe(
      'Consulta los detalles de esta oportunidad laboral.'
    );
  });

  it.each([1, 50, 100, 179, 180])(
    'should preserve descriptions with %i characters',
    length => {

      const description = 'A'.repeat(length);

      expect(component.summarizeDescription(description))
        .toBe(description);
    }
  );

  it.each([181, 200, 500, 1000])(
    'should truncate descriptions with %i characters',
    length => {

      const description = 'A'.repeat(length);

      expect(component.summarizeDescription(description))
        .toBe('A'.repeat(180) + '...');
    }
  );

  it('should trim trailing spaces from truncated description', () => {

    const description =
      'A'.repeat(175) + '     ' + 'Texto adicional';

    expect(component.summarizeDescription(description))
      .toBe('A'.repeat(175) + '...');
  });

  // ==========================================
  // 25. RENDERIZADO GENERAL
  // ==========================================

  it('should render main search sections', async () => {

    fixture.detectChanges();
    await fixture.whenStable();

    expect(query('.job-search-page')).not.toBeNull();
    expect(query('.search-banner')).not.toBeNull();
    expect(query('.search-form')).not.toBeNull();
    expect(query('.filters-sidebar')).not.toBeNull();
    expect(query('.results-section')).not.toBeNull();
  });

  it('should display a salary validation error from the actual input and allow correction', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const input = query('input[aria-label="Salario mínimo"]') as HTMLInputElement;
    searchJobOffers.mockClear();
    expect(input.inputMode).toBe('decimal');
    input.value = '-50';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(text('#salary-range-error')).toContain('Ingresa salarios');
    expect(searchJobOffers).not.toHaveBeenCalled();

    input.value = '100.50';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(query('#salary-range-error')).toBeNull();
    expect(searchJobOffers).toHaveBeenCalledWith(
      expect.objectContaining({ minSalary: 100.5 })
    );
  });

  it('should render dashboard navigation link', () => {

    fixture.detectChanges();

    expect(query('.btn-back')?.getAttribute('href'))
      .toBe('/worker/dashboard');
  });

  it('should render empty results state', () => {

    fixture.detectChanges();

    expect(text('.state-card h3'))
      .toBe('No encontramos ofertas');

    expect(count('.job-card')).toBe(0);
  });

  it('should render singular result label', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    expect(text('.results-heading h2'))
      .toContain('1 oferta encontrada');
  });

  it('should render plural result label', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(3))
    );

    fixture.detectChanges();

    expect(text('.results-heading h2'))
      .toContain('3 ofertas encontradas');
  });

  it('should render available job offers', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    expect(count('.job-card')).toBe(1);
    expect(text('.job-title')).toBe(baseOffer.title);
    expect(text('.company-name')).toBe(baseOffer.companyName);
    expect(text('.company-logo')).toBe('TA');
    expect(text('.job-status')).toBe('Activa');
    expect(text('.job-description')).toBe(baseOffer.description);
  });

  it('should render offer detail links', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    expect(query('.job-title')?.getAttribute('href'))
      .toBe('/job-offers/1');

    expect(query('.btn-view')?.getAttribute('href'))
      .toBe('/job-offers/1');
  });

  it.each([
    ['FORMAL', 'Formal'],
    ['INFORMAL', 'Informal'],
    [null, 'Pendiente de clasificación']
  ] as const)(
    'should render employment badge %s',
    (employmentType, expected) => {

      searchJobOffers.mockReturnValue(of([
        createOffer({ employmentType })
      ]));

      fixture.detectChanges();

      expect(text('.employment-type-badge'))
        .toBe(expected);

      expect(
        query('.employment-type-badge')
          ?.classList.contains('formal')
      ).toBe(employmentType === 'FORMAL');

      expect(
        query('.employment-type-badge')
          ?.classList.contains('informal')
      ).toBe(employmentType === 'INFORMAL');
    }
  );

  it('should render availability when present', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    expect(count('.job-tags .job-tag')).toBe(3);
    expect(text('.job-tags')).toContain('Tiempo Completo');
  });

  it('should omit availability when missing', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({ availability: null })
    ]));

    fixture.detectChanges();

    expect(count('.job-tags .job-tag')).toBe(2);
  });

  it('should render negotiable salary and unspecified type', () => {

    searchJobOffers.mockReturnValue(of([
      createOffer({
        salary: null,
        salaryType: null
      })
    ]));

    fixture.detectChanges();

    expect(text('.job-salary strong')).toBe('A convenir');
    expect(text('.job-salary span')).toBe('No especificado');
  });

  // ==========================================
  // 26. ESTADOS DE CARGA Y ERROR EN HTML
  // ==========================================

  it('should render loading state while searching', () => {

    const response = new Subject<JobOffer[]>();

    searchJobOffers.mockReturnValue(response);

    fixture.detectChanges();

    expect(text('.state-card h3'))
      .toBe('Buscando oportunidades');

    expect(query('.spinner')).not.toBeNull();

    response.next([baseOffer]);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();
    expect(count('.job-card')).toBe(1);
  });

  it('should render error and retry successfully', () => {

    searchJobOffers
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of([baseOffer]));

    fixture.detectChanges();

    expect(text('.state-card h3'))
      .toBe('No pudimos cargar las ofertas');

    const retryButton = query('.state-card .btn-primary');

    expect(retryButton).not.toBeNull();

    retryButton?.click();

    fixture.detectChanges();

    expect(searchJobOffers).toHaveBeenCalledTimes(2);
    expect(query('.state-card')).toBeNull();
    expect(count('.job-card')).toBe(1);
  });

  it('should clear filters from empty results state', () => {

    fixture.detectChanges();

    component.category.set('Tecnologia');

    fixture.detectChanges();

    query('.state-card .btn-primary')?.click();

    fixture.detectChanges();

    expect(component.category()).toBe('');
    expect(component.activeFilters()).toBe(0);

    expect(searchJobOffers).toHaveBeenLastCalledWith(
      emptyFilters
    );
  });

  // ==========================================
  // 27. INTERACCION CON FILTROS EN HTML
  // ==========================================

  it('should render dynamic filter options', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    expect(query(
      'input[name="categoria"][value="Tecnologia"]'
    )).not.toBeNull();

    expect(query(
      'input[name="modalidad"][value="PRESENCIAL"]'
    )).not.toBeNull();

    expect(query(
      'input[name="availability"][value="TIEMPO_COMPLETO"]'
    )).not.toBeNull();

    expect(query(
      '#ubicaciones-list option[value="Abancay"]'
    )).not.toBeNull();
  });

  it('should apply category using radio input', () => {

    searchJobOffers.mockReturnValue(of([baseOffer]));

    fixture.detectChanges();

    const input = query(
      'input[name="categoria"][value="Tecnologia"]'
    ) as HTMLInputElement;

    expect(input).not.toBeNull();

    input.click();

    fixture.detectChanges();

    expect(component.category()).toBe('Tecnologia');

    expect(searchJobOffers).toHaveBeenLastCalledWith(
      expect.objectContaining({
        category: 'Tecnologia'
      })
    );
  });

  it('should apply informal employment using radio input', () => {

    fixture.detectChanges();

    const input = query(
      'input[name="employmentType"][value="INFORMAL"]'
    ) as HTMLInputElement;

    expect(input).not.toBeNull();

    input.click();

    fixture.detectChanges();

    expect(component.employmentType()).toBe('INFORMAL');

    expect(searchJobOffers).toHaveBeenLastCalledWith(
      expect.objectContaining({
        employmentType: 'INFORMAL'
      })
    );
  });

  it('should render all nine active filter chips', () => {

    fixture.detectChanges();

    component.searchTerm.set('Java');
    component.location.set('Abancay');
    component.category.set('Tecnologia');
    component.modality.set('PRESENCIAL');
    component.employmentType.set('FORMAL');
    component.availability.set('TIEMPO_COMPLETO');
    component.salaryType.set('MENSUAL');
    component.minimumSalary.set(1000);
    component.maximumSalary.set(5000);

    fixture.detectChanges();

    expect(text('.filter-count')).toBe('9');
    expect(count('.active-filters button')).toBe(9);
  });

  it('should remove keyword filter using its chip', () => {

    fixture.detectChanges();

    component.searchTerm.set('Java');

    fixture.detectChanges();

    query('.active-filters button')?.click();

    fixture.detectChanges();

    expect(component.searchTerm()).toBe('');
    expect(query('.active-filters')).toBeNull();
  });

  it('should clear filters using sidebar button', () => {

    fixture.detectChanges();

    component.category.set('Tecnologia');
    component.location.set('Abancay');

    fixture.detectChanges();

    query('.clear-button')?.click();

    fixture.detectChanges();

    expect(component.activeFilters()).toBe(0);
    expect(query('.active-filters')).toBeNull();
  });

  it('should reset filters using reset button', () => {

    fixture.detectChanges();

    component.employmentType.set('FORMAL');

    fixture.detectChanges();

    query('.btn-reset')?.click();

    fixture.detectChanges();

    expect(component.employmentType()).toBe('TODAS');
    expect(component.activeFilters()).toBe(0);
  });

  it('should submit search form', async () => {

    fixture.detectChanges();
    await fixture.whenStable();

    component.searchTerm.set('Java');

    const form = query('.search-form');

    expect(form).not.toBeNull();

    form?.dispatchEvent(
      new Event('submit', {
        bubbles: true,
        cancelable: true
      })
    );

    expect(searchJobOffers).toHaveBeenLastCalledWith(
      expect.objectContaining({
        keyword: 'Java'
      })
    );
  });

  // ==========================================
  // 28. INTERACCION MOVIL
  // ==========================================

  it('should toggle mobile sidebar using button', () => {

    fixture.detectChanges();

    const button = query('.mobile-filter-button');

    expect(button?.getAttribute('aria-expanded'))
      .toBe('false');

    button?.click();

    fixture.detectChanges();

    expect(component.mobileFiltersOpen()).toBe(true);

    expect(
      query('.filters-sidebar')
        ?.classList.contains('mobile-open')
    ).toBe(true);

    expect(button?.getAttribute('aria-expanded'))
      .toBe('true');

    button?.click();

    fixture.detectChanges();

    expect(component.mobileFiltersOpen()).toBe(false);

    expect(
      query('.filters-sidebar')
        ?.classList.contains('mobile-open')
    ).toBe(false);
  });

  // ==========================================
  // 29. PAGINACION EN HTML
  // ==========================================

  it('should render six offers per page', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    expect(count('.job-card')).toBe(6);
    expect(count('.pagination-buttons button')).toBe(5);
  });

  it('should hide pagination buttons for a single page', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(3))
    );

    fixture.detectChanges();

    expect(query('.pagination-buttons')).toBeNull();
  });

  it('should disable previous button on first page', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    const previous = query(
      'button[aria-label="Página anterior"]'
    ) as HTMLButtonElement;

    expect(previous.disabled).toBe(true);
  });

  it('should navigate to next page using button', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    query('button[aria-label="Página siguiente"]')?.click();

    fixture.detectChanges();

    expect(component.currentPage()).toBe(2);
    expect(count('.job-card')).toBe(6);

    expect(text('.pagination-info').replace(/\s+/g, ' '))
      .toBe('Mostrando 7 - 12 de 14 ofertas');
  });

  it('should navigate to previous page using button', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    component.changePage(2);

    fixture.detectChanges();

    query('button[aria-label="Página anterior"]')?.click();

    fixture.detectChanges();

    expect(component.currentPage()).toBe(1);
  });

  it('should disable next button on last page', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    component.changePage(3);

    fixture.detectChanges();

    const next = query(
      'button[aria-label="Página siguiente"]'
    ) as HTMLButtonElement;

    expect(next.disabled).toBe(true);
    expect(count('.job-card')).toBe(2);

    expect(text('.pagination-info').replace(/\s+/g, ' '))
      .toBe('Mostrando 13 - 14 de 14 ofertas');
  });

  it('should identify current page for accessibility', () => {

    searchJobOffers.mockReturnValue(
      of(createOffers(14))
    );

    fixture.detectChanges();

    component.changePage(2);

    fixture.detectChanges();

    expect(text('.pagination-buttons .current'))
      .toBe('2');

    expect(
      query('.pagination-buttons .current')
        ?.getAttribute('aria-current')
    ).toBe('page');
  });

});