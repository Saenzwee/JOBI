import {
  ComponentFixture,
  TestBed
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';

import {
  of,
  Subject,
  throwError
} from 'rxjs';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AdminApplications } from './applications';

import {
  Application,
  ApplicationStatus
} from '../../../../core/models/application.model';

import {
  ApplicationService
} from '../../../../core/services/application.service';

describe('AdminApplications', () => {

  let fixture: ComponentFixture<AdminApplications>;
  let component: AdminApplications;

  let getApplications: ReturnType<typeof vi.fn>;
  let getApplicationById: ReturnType<typeof vi.fn>;

  // ==========================================
  // DATOS DE PRUEBA
  // ==========================================

  const pending: Application = {
    id: 1,
    workerId: 10,
    jobOfferId: 100,
    workerFirstName: 'José Carlos',
    workerLastName: 'Quispe',
    occupation: 'Ingeniero informático',
    jobTitle: 'Desarrollador Java',
    companyName: 'Tecnología Apurímac',
    skillsSnapshot: 'Java, Angular, MySQL',
    experienceSnapshot: 'Dos años de experiencia',
    availabilitySnapshot: 'Tiempo completo',
    employmentType: 'FORMAL',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T10:00:00',
    cvAvailable: true,
    cvFileName: 'cv-jose.pdf',
    message: 'Estoy interesado en la oferta.'
  };

  const accepted: Application = {
    ...pending,
    id: 2,
    workerId: 20,
    jobOfferId: 200,
    workerFirstName: 'María',
    workerLastName: 'Huamán',
    occupation: 'Diseñadora gráfica',
    jobTitle: 'Diseño publicitario',
    companyName: 'Servicios Andinos',
    skillsSnapshot: 'Photoshop, Illustrator',
    experienceSnapshot: 'Tres años de experiencia',
    availabilitySnapshot: 'Medio tiempo',
    employmentType: 'INFORMAL',
    status: 'ACEPTADA',
    applicationDate: '2026-12-13T10:00:00',
    cvAvailable: false,
    cvFileName: null,
    message: 'Tengo experiencia en diseño.'
  };

  const rejected: Application = {
    ...pending,
    id: 3,
    workerId: 30,
    jobOfferId: 300,
    workerFirstName: 'Luis',
    workerLastName: 'Torres',
    occupation: 'Técnico electricista',
    jobTitle: 'Mantenimiento eléctrico',
    companyName: 'Electro Sur',
    skillsSnapshot: null,
    experienceSnapshot: null,
    availabilitySnapshot: null,
    employmentType: null,
    status: 'RECHAZADA',
    applicationDate: '2026-12-12T10:00:00',
    cvAvailable: false,
    cvFileName: null,
    message: null
  };

  const cancelled: Application = {
    ...pending,
    id: 4,
    workerId: 40,
    jobOfferId: 400,
    workerFirstName: 'Ana',
    workerLastName: 'Flores',
    occupation: 'Contadora',
    jobTitle: 'Asistente contable',
    companyName: 'Comercial del Valle',
    skillsSnapshot: 'Excel, contabilidad',
    experienceSnapshot: 'Un año de experiencia',
    availabilitySnapshot: 'Inmediata',
    employmentType: 'FORMAL',
    status: 'CANCELADA',
    applicationDate: '2026-12-11T10:00:00',
    message: 'Disponible para trabajar.'
  };

  const applications = [
    pending,
    accepted,
    rejected,
    cancelled
  ];

  const statuses: ApplicationStatus[] = [
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ];

  // ==========================================
  // FUNCIONES AUXILIARES
  // ==========================================

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({ status })
    );
  }

  function query<T extends HTMLElement = HTMLElement>(
    selector: string
  ): T | null {

    const root = fixture.nativeElement as HTMLElement;

    return root.querySelector<T>(selector);
  }

  function queryAll<T extends HTMLElement = HTMLElement>(
    selector: string
  ): T[] {

    const root = fixture.nativeElement as HTMLElement;

    return Array.from(root.querySelectorAll<T>(selector));
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function rows(): HTMLTableRowElement[] {
    return queryAll<HTMLTableRowElement>('tbody tr');
  }

  function button(label: string): HTMLButtonElement {

    const result = queryAll<HTMLButtonElement>('button')
      .find(item => item.textContent?.trim() === label);

    if (!result) {
      throw new Error(`Boton no encontrado: ${label}`);
    }

    return result;
  }

  function filteredIds(): number[] {

    return component.filteredApplications()
      .map(application => application.id);
  }

  function expectedDate(date: string): string {

    return new Intl.DateTimeFormat('es-PE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(new Date(date));
  }

  function openDetail(application: Application): void {

    fixture.detectChanges();

    component.viewApplication(application);

    fixture.detectChanges();
  }

  function detailValue(label: string): string {

    const item = queryAll('.detail-item').find(
      element =>
        element.querySelector('span')
          ?.textContent?.trim() === label
    );

    return item?.querySelector('strong')
      ?.textContent?.trim() ?? '';
  }

  beforeEach(async () => {

    getApplications = vi.fn()
      .mockReturnValue(of(applications));

    getApplicationById = vi.fn()
      .mockImplementation((id: number) => {

        const application = applications.find(
          item => item.id === id
        );

        return application
          ? of(application)
          : httpError(404);
      });

    await TestBed.configureTestingModule({
      imports: [AdminApplications],
      providers: [
        {
          provide: ApplicationService,
          useValue: {
            getApplications,
            getApplicationById
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminApplications);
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

  it('should initialize empty application list', () => {

    expect(component.applications()).toEqual([]);
    expect(component.filteredApplications()).toEqual([]);
  });

  it('should initialize loading state', () => {

    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
  });

  it('should initialize default search', () => {
    expect(component.searchText()).toBe('');
  });

  it('should initialize default status filter', () => {
    expect(component.statusFilter()).toBe('TODAS');
  });

  it('should initialize detail state', () => {

    expect(component.selectedApplication()).toBeNull();
    expect(component.loadingApplicationDetail()).toBe(false);
    expect(component.detailError()).toBe('');
  });

  // ==========================================
  // 2. CARGA DE POSTULACIONES
  // ==========================================

  it('should load applications on initialization', () => {

    const load = vi.spyOn(component, 'loadApplications');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(getApplications).toHaveBeenCalledTimes(1);
  });

  it('should load all applications', () => {

    component.loadApplications();

    expect(component.applications()).toEqual(applications);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should preserve application order', () => {

    component.loadApplications();

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should load an empty application list', () => {

    getApplications.mockReturnValue(of([]));

    component.loadApplications();

    expect(component.applications()).toEqual([]);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should clear previous error before loading', () => {

    component.error.set('Error anterior');

    component.loadApplications();

    expect(component.error()).toBe('');
  });

  it('should replace existing application list', () => {

    component.applications.set(applications);

    getApplications.mockReturnValue(of([accepted]));

    component.loadApplications();

    expect(component.applications()).toEqual([accepted]);
  });

  it('should clear existing records when response is empty', () => {

    component.applications.set(applications);

    getApplications.mockReturnValue(of([]));

    component.loadApplications();

    expect(component.applications()).toEqual([]);
  });

  it('should remain loading until response arrives', () => {

    const response = new Subject<Application[]>();

    getApplications.mockReturnValue(response);

    component.loading.set(false);

    component.loadApplications();

    expect(component.loading()).toBe(true);
    expect(component.applications()).toEqual([]);

    response.next(applications);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.applications()).toEqual(applications);
  });

  it('should preserve previous records while refreshing', () => {

    const response = new Subject<Application[]>();

    component.applications.set(applications);

    getApplications.mockReturnValue(response);

    component.loadApplications();

    expect(component.loading()).toBe(true);
    expect(component.applications()).toEqual(applications);

    response.next([pending]);
    response.complete();

    expect(component.applications()).toEqual([pending]);
    expect(component.loading()).toBe(false);
  });

  it('should preserve active filters after refresh', () => {

    component.setSearchText('Jose');
    component.setStatusFilter('PENDIENTE');

    component.loadApplications();

    expect(component.searchText()).toBe('Jose');
    expect(component.statusFilter()).toBe('PENDIENTE');
    expect(filteredIds()).toEqual([1]);
  });

  // ==========================================
  // 3. ERRORES DEL LISTADO
  // ==========================================

  it('should handle forbidden application listing', () => {

    getApplications.mockReturnValue(httpError(403));

    component.loadApplications();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar las postulaciones.'
    );
  });

  it.each([
    0, 400, 401, 404, 409, 422, 429, 500, 502, 503
  ])(
    'should handle application listing error %i',
    status => {

      getApplications.mockReturnValue(httpError(status));

      component.loadApplications();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar las postulaciones.'
      );
    }
  );

  it('should handle unexpected listing error', () => {

    getApplications.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.loadApplications();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar las postulaciones.'
    );
  });

  it('should preserve existing applications after failure', () => {

    component.applications.set(applications);

    getApplications.mockReturnValue(httpError(500));

    component.loadApplications();

    expect(component.applications()).toEqual(applications);
    expect(component.error()).not.toBe('');
  });

  it('should handle delayed listing error', () => {

    const response = new Subject<Application[]>();

    getApplications.mockReturnValue(response);

    component.loadApplications();

    expect(component.loading()).toBe(true);

    response.error(new HttpErrorResponse({ status: 403 }));

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar las postulaciones.'
    );
  });

  it('should recover after listing error', () => {

    getApplications
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(applications));

    component.loadApplications();

    expect(component.error()).not.toBe('');

    component.loadApplications();

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);
    expect(component.applications()).toEqual(applications);
  });

  // ==========================================
  // 4. BUSQUEDA DE POSTULACIONES
  // ==========================================

  const searchCases: Array<[string, number[]]> = [

    ['José', [1]],
    ['Jose', [1]],
    ['JOSE', [1]],
    ['  jose  ', [1]],
    ['Carlos', [1]],
    ['Quispe', [1]],
    ['José Carlos Quispe', [1]],
    ['Ingeniero informático', [1]],
    ['ingeniero informatico', [1]],
    ['Desarrollador Java', [1]],
    ['desarrollador', [1]],
    ['Java', [1]],
    ['Tecnología Apurímac', [1]],
    ['tecnologia apurimac', [1]],
    ['APURIMAC', [1]],

    ['María', [2]],
    ['Maria', [2]],
    ['MARIA', [2]],
    ['Huamán', [2]],
    ['huaman', [2]],
    ['María Huamán', [2]],
    ['Diseñadora gráfica', [2]],
    ['disenadora grafica', [2]],
    ['Diseño publicitario', [2]],
    ['diseno publicitario', [2]],
    ['Servicios Andinos', [2]],
    ['ANDINOS', [2]],

    ['Luis', [3]],
    ['Torres', [3]],
    ['Luis Torres', [3]],
    ['Técnico electricista', [3]],
    ['tecnico electricista', [3]],
    ['Mantenimiento eléctrico', [3]],
    ['mantenimiento electrico', [3]],
    ['Electro Sur', [3]],

    ['Ana Flores', [4]],
    ['Flores', [4]],
    ['Contadora', [4]],
    ['Asistente contable', [4]],
    ['Comercial del Valle', [4]],
    ['VALLE', [4]],

    ['Inexistente', []],
    ['xxxxxxxx', []],
    ['Photoshop', []],
    ['MySQL', []],
    ['Tiempo completo', []],
    ['Estoy interesado en la oferta.', []],
    ['cv-jose.pdf', []]
  ];

  it.each(searchCases)(
    'should search applications using %s',
    (search, expected) => {

      component.applications.set(applications);

      component.setSearchText(search);

      expect(component.searchText()).toBe(search);
      expect(filteredIds()).toEqual(expected);
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should return all applications for blank search %s',
    search => {

      component.applications.set(applications);

      component.setSearchText(search);

      expect(filteredIds()).toEqual([1, 2, 3, 4]);
    }
  );

  it('should match multiple applications', () => {

    component.applications.set(applications);

    component.setSearchText('a');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should search without additional HTTP requests', () => {

    component.applications.set(applications);

    component.setSearchText('Jose');

    expect(filteredIds()).toEqual([1]);
    expect(getApplications).not.toHaveBeenCalled();
    expect(getApplicationById).not.toHaveBeenCalled();
  });

  it('should preserve original records during search', () => {

    component.applications.set(applications);

    component.setSearchText('Jose');

    expect(filteredIds()).toEqual([1]);
    expect(component.applications()).toEqual(applications);
  });

  it('should restore all applications after clearing search', () => {

    component.applications.set(applications);

    component.setSearchText('Jose');

    expect(filteredIds()).toEqual([1]);

    component.setSearchText('');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  // ==========================================
  // 5. FILTRO POR ESTADO
  // ==========================================

  const statusCases: Array<[string, number[]]> = [
    ['TODAS', [1, 2, 3, 4]],
    ['PENDIENTE', [1]],
    ['ACEPTADA', [2]],
    ['RECHAZADA', [3]],
    ['CANCELADA', [4]]
  ];

  it.each(statusCases)(
    'should filter applications by status %s',
    (status, expected) => {

      component.applications.set(applications);

      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe(status);
      expect(filteredIds()).toEqual(expected);
    }
  );

  it.each([
    '',
    'TODOS',
    'ACTIVA',
    'FINALIZADO',
    'INEXISTENTE',
    'pendiente',
    'aceptada',
    ' PENDIENTE ',
    'RECHAZADO',
    'CANCELADO'
  ])(
    'should reject invalid status filter %s',
    status => {

      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe('TODAS');
    }
  );

  it.each(statuses)(
    'should preserve valid status after invalid value %s',
    status => {

      component.setStatusFilter(status);

      component.setStatusFilter('INVALIDO');

      expect(component.statusFilter()).toBe(status);
    }
  );

  it('should return empty list when status has no matches', () => {

    component.applications.set([pending]);

    component.setStatusFilter('ACEPTADA');

    expect(filteredIds()).toEqual([]);
  });

  it('should restore all statuses', () => {

    component.applications.set(applications);

    component.setStatusFilter('PENDIENTE');

    expect(filteredIds()).toEqual([1]);

    component.setStatusFilter('TODAS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  // ==========================================
  // 6. FILTROS COMBINADOS
  // ==========================================

  const combinedCases: Array<
    [string, string, number[]]
  > = [

    ['Jose', 'PENDIENTE', [1]],
    ['Maria', 'ACEPTADA', [2]],
    ['Luis', 'RECHAZADA', [3]],
    ['Ana Flores', 'CANCELADA', [4]],

    ['Jose', 'ACEPTADA', []],
    ['Maria', 'PENDIENTE', []],
    ['Luis', 'CANCELADA', []],
    ['Ana Flores', 'RECHAZADA', []],

    ['Java', 'TODAS', [1]],
    ['Andinos', 'TODAS', [2]],
    ['Electro Sur', 'TODAS', [3]],
    ['Contadora', 'TODAS', [4]],

    ['', 'PENDIENTE', [1]],
    ['', 'ACEPTADA', [2]],
    ['', 'RECHAZADA', [3]],
    ['', 'CANCELADA', [4]],

    ['Inexistente', 'TODAS', []],
    ['Inexistente', 'PENDIENTE', []],
    ['  ', 'TODAS', [1, 2, 3, 4]]
  ];

  it.each(combinedCases)(
    'should combine search %s and status %s',
    (search, status, expected) => {

      component.applications.set(applications);

      component.setSearchText(search);
      component.setStatusFilter(status);

      expect(filteredIds()).toEqual(expected);
    }
  );

  it('should clear combined filters', () => {

    component.applications.set(applications);

    component.setSearchText('Jose');
    component.setStatusFilter('PENDIENTE');

    expect(filteredIds()).toEqual([1]);

    component.setSearchText('');
    component.setStatusFilter('TODAS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should recalculate results after list changes', () => {

    component.applications.set(applications);

    component.setStatusFilter('ACEPTADA');

    expect(filteredIds()).toEqual([2]);

    component.applications.set([pending, rejected]);

    expect(filteredIds()).toEqual([]);
  });

  // ==========================================
  // 7. CONSULTA DE DETALLE
  // ==========================================

  it.each(applications)(
    'should consult application $id',
    application => {

      component.viewApplication(application);

      expect(getApplicationById)
        .toHaveBeenCalledWith(application.id);

      expect(component.selectedApplication())
        .toEqual(application);

      expect(component.loadingApplicationDetail())
        .toBe(false);

      expect(component.detailError()).toBe('');
    }
  );

  it('should display initial record while loading detail', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    component.viewApplication(pending);

    expect(component.selectedApplication()).toEqual(pending);

    expect(component.loadingApplicationDetail()).toBe(true);

    expect(component.detailError()).toBe('');

    response.next(pending);
    response.complete();

    expect(component.loadingApplicationDetail()).toBe(false);
  });

  it('should replace initial record with detailed response', () => {

    const details: Application = {
      ...pending,
      message: 'Mensaje actualizado desde el servidor.',
      skillsSnapshot: 'Java, Spring Boot, Angular'
    };

    getApplicationById.mockReturnValue(of(details));

    component.viewApplication(pending);

    expect(component.selectedApplication()).toEqual(details);
  });

  it('should clear previous detail error', () => {

    component.detailError.set('Error anterior');

    component.viewApplication(pending);

    expect(component.detailError()).toBe('');
  });

  it('should not modify original application list', () => {

    component.applications.set(applications);

    getApplicationById.mockReturnValue(
      of({
        ...pending,
        message: 'Detalle actualizado'
      })
    );

    component.viewApplication(pending);

    expect(component.applications()).toEqual(applications);
  });

  it('should consult detail without reloading listing', () => {

    component.viewApplication(pending);

    expect(getApplications).not.toHaveBeenCalled();

    expect(getApplicationById)
      .toHaveBeenCalledTimes(1);
  });

  it('should allow consultation of cancelled applications', () => {

    component.viewApplication(cancelled);

    expect(component.selectedApplication())
      .toEqual(cancelled);
  });

  // ==========================================
  // 8. ERRORES DE DETALLE
  // ==========================================

  it.each([
    0, 400, 401, 403, 404, 409, 422, 429, 500, 503
  ])(
    'should handle application detail error %i',
    status => {

      getApplicationById.mockReturnValue(httpError(status));

      component.viewApplication(pending);

      expect(component.loadingApplicationDetail())
        .toBe(false);

      expect(component.detailError()).toBe(
        'No se pudo consultar el detalle de la postulación.'
      );

      expect(component.selectedApplication())
        .toEqual(pending);
    }
  );

  it('should handle unexpected detail error', () => {

    getApplicationById.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.viewApplication(pending);

    expect(component.loadingApplicationDetail())
      .toBe(false);

    expect(component.detailError()).toBe(
      'No se pudo consultar el detalle de la postulación.'
    );
  });

  it('should recover after detail request failure', () => {

    getApplicationById
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(pending));

    component.viewApplication(pending);

    expect(component.detailError()).not.toBe('');

    component.viewApplication(pending);

    expect(component.detailError()).toBe('');

    expect(component.selectedApplication())
      .toEqual(pending);
  });

  it('should keep listing error separate from detail error', () => {

    component.error.set('Error del listado');

    getApplicationById.mockReturnValue(httpError(404));

    component.viewApplication(pending);

    expect(component.error()).toBe('Error del listado');

    expect(component.detailError()).not.toBe('');
  });

  // ==========================================
  // 9. RESPUESTAS DESACTUALIZADAS
  // ==========================================

  it('should ignore detail response after closing modal', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    component.viewApplication(pending);

    component.selectedApplication.set(null);

    response.next(pending);
    response.complete();

    expect(component.selectedApplication()).toBeNull();

    expect(component.loadingApplicationDetail())
      .toBe(false);
  });

  it('should ignore detail error after closing modal', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    component.viewApplication(pending);

    component.selectedApplication.set(null);

    response.error(new HttpErrorResponse({ status: 500 }));

    expect(component.selectedApplication()).toBeNull();
    expect(component.detailError()).toBe('');

    expect(component.loadingApplicationDetail())
      .toBe(false);
  });

  it('should ignore previous detail after selecting another record', () => {

    const first = new Subject<Application>();
    const second = new Subject<Application>();

    getApplicationById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewApplication(pending);
    component.viewApplication(accepted);

    first.next({
      ...pending,
      message: 'Respuesta anterior'
    });

    first.complete();

    expect(component.selectedApplication())
      .toEqual(accepted);

    second.next({
      ...accepted,
      message: 'Respuesta actual'
    });

    second.complete();

    expect(component.selectedApplication()?.id).toBe(2);

    expect(component.selectedApplication()?.message)
      .toBe('Respuesta actual');
  });

  it('should ignore previous detail error after changing selection', () => {

    const first = new Subject<Application>();
    const second = new Subject<Application>();

    getApplicationById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewApplication(pending);
    component.viewApplication(accepted);

    first.error(new HttpErrorResponse({ status: 404 }));

    expect(component.selectedApplication())
      .toEqual(accepted);

    expect(component.detailError()).toBe('');

    second.next(accepted);
    second.complete();

    expect(component.selectedApplication())
      .toEqual(accepted);
  });

  it('should preserve latest detail when older request finishes later', () => {

    const first = new Subject<Application>();
    const second = new Subject<Application>();

    getApplicationById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewApplication(pending);
    component.viewApplication(accepted);

    const latest: Application = {
      ...accepted,
      message: 'Detalle mas reciente'
    };

    second.next(latest);
    second.complete();

    first.next(pending);
    first.complete();

    expect(component.selectedApplication()).toEqual(latest);
  });

  // ==========================================
  // 10. FORMATO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-14T10:00:00',
    '2026-12-13T10:00:00',
    '2026-12-12T10:00:00',
    '2026-12-11T10:00:00',
    '2026-01-01T12:00:00',
    '2026-06-15T15:30:00',
    '2024-02-29T12:00:00',
    '2027-01-15',
    '2000-01-01',
    '2030-12-31'
  ])(
    'should format valid date %s',
    date => {

      expect(component.formatDate(date))
        .toBe(expectedDate(date));
    }
  );

  it.each([
    '',
    ' ',
    'fecha-invalida',
    'not-a-date',
    '2026-99-99',
    '2026-13-01',
    '2026-12-99',
    'invalid'
  ])(
    'should handle invalid date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('No disponible');
    }
  );

  // ==========================================
  // 11. INTERFAZ DEL LISTADO
  // ==========================================

  it('should render administration heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Postulaciones');

    expect(text('.page-eyebrow'))
      .toBe('ADMINISTRACIÓN');
  });

  it('should render application history heading', () => {

    fixture.detectChanges();

    expect(text('.card-heading h2'))
      .toBe('Historial de postulaciones');
  });

  it('should render supervision description', () => {

    fixture.detectChanges();

    expect(text('.page-heading p')).toContain(
      'Supervisa solicitudes y decisiones sin modificarlas'
    );
  });

  it('should render all application records', () => {

    fixture.detectChanges();

    expect(rows()).toHaveLength(4);
  });

  it('should render expected table headers', () => {

    fixture.detectChanges();

    const headers = queryAll('thead th')
      .map(item => item.textContent?.trim());

    expect(headers).toEqual([
      'Trabajador',
      'Oferta',
      'Empleador',
      'Tipo de empleo',
      'Estado',
      'Fecha',
      'Acciones'
    ]);
  });

  it.each(applications)(
    'should render application information $id',
    application => {

      fixture.detectChanges();

      const index = applications.findIndex(
        item => item.id === application.id
      );

      const content = rows()[index].textContent ?? '';

      expect(content).toContain(application.workerFirstName);
      expect(content).toContain(application.workerLastName);
      expect(content).toContain(application.occupation);
      expect(content).toContain(application.jobTitle);
      expect(content).toContain(application.companyName);
      expect(content).toContain(application.status);

      expect(content).toContain(
        expectedDate(application.applicationDate)
      );
    }
  );

  it.each([
    [0, 'Formal'],
    [1, 'Informal'],
    [2, 'Pendiente de clasificación'],
    [3, 'Formal']
  ] as const)(
    'should render employment type for row %i',
    (index, label) => {

      fixture.detectChanges();

      expect(rows()[index].cells[3].textContent?.trim())
        .toBe(label);
    }
  );

  it.each(statuses)(
    'should render status badge %s',
    status => {

      fixture.detectChanges();

      const badge = query(
        `.status-badge.status-${status.toLowerCase()}`
      );

      expect(badge).not.toBeNull();

      expect(badge?.textContent?.trim()).toBe(status);
    }
  );

  it('should render consultation actions only', () => {

    fixture.detectChanges();

    for (const row of rows()) {

      const actions = Array.from(
        row.querySelectorAll<HTMLButtonElement>('button')
      ).map(item => item.textContent?.trim());

      expect(actions).toEqual(['Consultar']);
    }
  });

  it('should render invalid date fallback', () => {

    getApplications.mockReturnValue(
      of([{
        ...pending,
        applicationDate: 'invalid'
      }])
    );

    fixture.detectChanges();

    expect(rows()[0].cells[5].textContent?.trim())
      .toBe('No disponible');
  });

  it('should render loading state', () => {

    const response = new Subject<Application[]>();

    getApplications.mockReturnValue(response);

    fixture.detectChanges();

    expect(query('.spinner')).not.toBeNull();

    expect(text('.empty-state'))
      .toContain('Cargando postulaciones...');

    expect(button('Actualizar').disabled).toBe(true);

    response.next(applications);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();
    expect(button('Actualizar').disabled).toBe(false);
    expect(rows()).toHaveLength(4);
  });

  it('should render empty list state', () => {

    getApplications.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay postulaciones para mostrar');

    expect(query('table')).toBeNull();
  });

  it('should render forbidden listing error', () => {

    getApplications.mockReturnValue(httpError(403));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No tienes permiso para consultar las postulaciones.'
    );
  });

  it('should render generic listing error', () => {

    getApplications.mockReturnValue(httpError(500));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No se pudieron cargar las postulaciones.'
    );
  });

  it('should refresh list using update button', () => {

    fixture.detectChanges();

    button('Actualizar').click();

    expect(getApplications).toHaveBeenCalledTimes(2);
  });

  it('should recover from listing error using update button', () => {

    getApplications
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(applications));

    fixture.detectChanges();

    expect(query('.alert-error')).not.toBeNull();

    button('Actualizar').click();

    fixture.detectChanges();

    expect(query('.alert-error')).toBeNull();
    expect(rows()).toHaveLength(4);
  });

  // ==========================================
  // 12. FILTROS DESDE HTML
  // ==========================================

  it('should render all status options', () => {

    fixture.detectChanges();

    const select = query<HTMLSelectElement>(
      'select[aria-label="Filtrar por estado"]'
    )!;

    expect(
      Array.from(select.options).map(option => option.value)
    ).toEqual([
      'TODAS',
      'PENDIENTE',
      'ACEPTADA',
      'RECHAZADA',
      'CANCELADA'
    ]);
  });

  it('should render readable status labels', () => {

    fixture.detectChanges();

    const select = query<HTMLSelectElement>(
      'select[aria-label="Filtrar por estado"]'
    )!;

    expect(
      Array.from(select.options)
        .map(option => option.textContent?.trim())
    ).toEqual([
      'Todos los estados',
      'Pendiente',
      'Aceptada',
      'Rechazada',
      'Cancelada'
    ]);
  });

  const htmlSearchCases: Array<[string, number[]]> = [
    ['Jose', [1]],
    ['Maria', [2]],
    ['Luis', [3]],
    ['Ana Flores', [4]],
    ['Java', [1]],
    ['Andinos', [2]],
    ['Inexistente', []],
    ['', [1, 2, 3, 4]]
  ];

  it.each(htmlSearchCases)(
    'should filter using search input %s',
    (value, expected) => {

      fixture.detectChanges();

      const input = query<HTMLInputElement>(
        'input[aria-label="Buscar postulación"]'
      )!;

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

  it.each(statusCases)(
    'should filter using status select %s',
    (value, expected) => {

      fixture.detectChanges();

      const select = query<HTMLSelectElement>(
        'select[aria-label="Filtrar por estado"]'
      )!;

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

  it('should render combined HTML filters', () => {

    fixture.detectChanges();

    const input = query<HTMLInputElement>(
      'input[aria-label="Buscar postulación"]'
    )!;

    const select = query<HTMLSelectElement>(
      'select[aria-label="Filtrar por estado"]'
    )!;

    input.value = 'Jose';

    input.dispatchEvent(
      new Event('input', { bubbles: true })
    );

    select.value = 'PENDIENTE';

    select.dispatchEvent(
      new Event('change', { bubbles: true })
    );

    fixture.detectChanges();

    expect(filteredIds()).toEqual([1]);
    expect(rows()).toHaveLength(1);
  });

  it('should render empty state for incompatible filters', () => {

    fixture.detectChanges();

    component.setSearchText('Jose');
    component.setStatusFilter('ACEPTADA');

    fixture.detectChanges();

    expect(rows()).toHaveLength(0);

    expect(text('.empty-state h3'))
      .toBe('No hay postulaciones para mostrar');
  });

  // ==========================================
  // 13. MODAL DE DETALLE
  // ==========================================

  it('should open application detail using consultation button', () => {

    fixture.detectChanges();

    button('Consultar').click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toEqual(pending);

    expect(query('.modal-card')).not.toBeNull();

    expect(text('#admin-application-title'))
      .toBe('Detalle de postulación');
  });

  it.each([0, 1, 2, 3])(
    'should consult correct application from row %i',
    index => {

      fixture.detectChanges();

      rows()[index].querySelector('button')?.click();

      fixture.detectChanges();

      expect(getApplicationById)
        .toHaveBeenCalledWith(applications[index].id);

      expect(component.selectedApplication())
        .toEqual(applications[index]);
    }
  );

  it.each(applications)(
    'should render worker name in detail $id',
    application => {

      openDetail(application);

      expect(text('.modal-heading p')).toBe(
        `${application.workerFirstName} ${application.workerLastName}`
      );
    }
  );

  it.each(applications)(
    'should render complete detail information $id',
    application => {

      openDetail(application);

      expect(detailValue('Ocupación'))
        .toBe(application.occupation);

      expect(detailValue('Oferta'))
        .toBe(application.jobTitle);

      expect(detailValue('Empleador'))
        .toBe(application.companyName);

      expect(detailValue('Estado'))
        .toBe(application.status);

      expect(detailValue('Fecha de registro'))
        .toBe(expectedDate(application.applicationDate));

      expect(detailValue('Tipo de empleo'))
        .toBe(
          application.employmentType
          || 'Pendiente de clasificación'
        );

      expect(detailValue('Mensaje'))
        .toBe(application.message || 'Sin mensaje');
    }
  );

  it('should render declared skills', () => {

    openDetail(pending);

    expect(detailValue('Habilidades declaradas'))
      .toBe(pending.skillsSnapshot);
  });

  it('should render declared experience', () => {

    openDetail(pending);

    expect(detailValue('Experiencia declarada'))
      .toBe(pending.experienceSnapshot);
  });

  it('should render declared availability', () => {

    openDetail(pending);

    expect(detailValue('Disponibilidad'))
      .toBe(pending.availabilitySnapshot);
  });

  it('should hide missing skills', () => {

    openDetail(rejected);

    expect(text('.detail-grid'))
      .not.toContain('Habilidades declaradas');
  });

  it('should hide missing experience', () => {

    openDetail(rejected);

    expect(text('.detail-grid'))
      .not.toContain('Experiencia declarada');
  });

  it('should hide missing availability', () => {

    openDetail(rejected);

    expect(text('.detail-grid'))
      .not.toContain('Disponibilidad');
  });

  it('should render empty message fallback', () => {

    openDetail(rejected);

    expect(detailValue('Mensaje')).toBe('Sin mensaje');
  });

  it('should handle empty optional detail fields', () => {

    const details: Application = {
      ...pending,
      skillsSnapshot: '',
      experienceSnapshot: '',
      availabilitySnapshot: '',
      message: ''
    };

    getApplicationById.mockReturnValue(of(details));

    openDetail(pending);

    const content = text('.detail-grid');

    expect(content).not.toContain('Habilidades declaradas');
    expect(content).not.toContain('Experiencia declarada');
    expect(content).not.toContain('Disponibilidad');

    expect(detailValue('Mensaje')).toBe('Sin mensaje');
  });

  it('should render supervision limitation in detail', () => {

    openDetail(pending);

    expect(text('.modal-card .admin-info')).toContain(
      'La decisión de contratación corresponde al empleador responsable.'
    );

    expect(text('.modal-card .admin-info'))
      .toContain('Este panel es de supervisión.');
  });

  it('should not render hiring actions in detail', () => {

    openDetail(pending);

    const actions = queryAll<HTMLButtonElement>(
      '.modal-card button'
    );

    expect(actions).toHaveLength(1);

    expect(actions[0].getAttribute('aria-label'))
      .toBe('Cerrar');
  });

  // ==========================================
  // 14. CARGA Y ERRORES DEL MODAL
  // ==========================================

  it('should render detail loading state', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    openDetail(pending);

    expect(query('.modal-card .spinner')).not.toBeNull();

    expect(text('.modal-card .empty-state'))
      .toContain('Cargando detalle...');

    expect(query('.detail-grid')).toBeNull();

    response.next(pending);
    response.complete();

    fixture.detectChanges();

    expect(query('.modal-card .spinner')).toBeNull();
    expect(query('.detail-grid')).not.toBeNull();
  });

  it.each([0, 403, 404, 500])(
    'should render detail error %i',
    status => {

      getApplicationById.mockReturnValue(httpError(status));

      openDetail(pending);

      expect(text('.modal-card .alert-error')).toBe(
        'No se pudo consultar el detalle de la postulación.'
      );

      expect(query('.detail-grid')).toBeNull();

      expect(query('.modal-card .spinner')).toBeNull();
    }
  );

  it('should render updated detail response', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    openDetail(pending);

    response.next({
      ...pending,
      message: 'Nuevo mensaje del servidor'
    });

    response.complete();

    fixture.detectChanges();

    expect(detailValue('Mensaje'))
      .toBe('Nuevo mensaje del servidor');
  });

  // ==========================================
  // 15. CIERRE Y ACCESIBILIDAD DEL MODAL
  // ==========================================

  it('should close detail using close button', () => {

    openDetail(pending);

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toBeNull();
    expect(query('.modal-card')).toBeNull();
  });

  it('should close detail using backdrop', () => {

    openDetail(pending);

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toBeNull();
    expect(query('.modal-card')).toBeNull();
  });

  it('should keep detail open when clicking content', () => {

    openDetail(pending);

    query('.modal-card')?.click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toEqual(pending);

    expect(query('.modal-card')).not.toBeNull();
  });

  it('should render accessible dialog attributes', () => {

    openDetail(pending);

    const dialog = query('[role="dialog"]');

    expect(dialog).not.toBeNull();

    expect(dialog?.getAttribute('aria-modal'))
      .toBe('true');

    expect(dialog?.getAttribute('aria-labelledby'))
      .toBe('admin-application-title');
  });

  it('should close detail while request is pending', () => {

    const response = new Subject<Application>();

    getApplicationById.mockReturnValue(response);

    openDetail(pending);

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toBeNull();

    response.next(pending);
    response.complete();

    fixture.detectChanges();

    expect(query('.modal-card')).toBeNull();
  });

  it('should close detail after request failure', () => {

    getApplicationById.mockReturnValue(httpError(500));

    openDetail(pending);

    expect(query('.modal-card .alert-error')).not.toBeNull();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedApplication()).toBeNull();
    expect(query('.modal-card')).toBeNull();
  });

});