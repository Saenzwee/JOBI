import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmployerDashboard } from './dashboard';
import { AuthService } from '../../../../core/services/auth.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { ContractService } from '../../../../core/services/contract.service';
import { EmployerContextService } from '../../services/employer-context.service';

import { Application } from '../../../../core/models/application.model';
import { Contract } from '../../../../core/models/contract.model';
import { EmployerProfile } from '../../../../core/models/employer-profile.model';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';

describe('EmployerDashboard', () => {

  let component: EmployerDashboard;

  const user = {
    userId: 2,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    roles: ['EMPLEADOR']
  };

  const currentUser = signal<typeof user | null>(user);

  const profile: EmployerProfile = {
    id: 10,
    userId: 2,
    employerType: 'EMPRESA',
    companyName: 'Tech Apurimac',
    ruc: '20123456789',
    description: 'Desarrollo de software',
    address: 'Av. Principal 123',
    location: 'Abancay',
    updatedAt: '2026-12-14T10:00:00'
  };

  const offer = {
    id: 1,
    employerId: 10,
    title: 'Desarrollador Java',
    status: 'ACTIVA',
    employmentType: 'FORMAL',
    salary: 1500,
    publishedAt: '2026-12-10T10:00:00'
  } as EmployerJobOffer;

  const secondOffer = {
    ...offer,
    id: 2,
    title: 'Desarrollador Angular',
    status: 'PAUSADA',
    publishedAt: '2026-12-12T10:00:00'
  } as EmployerJobOffer;

  const thirdOffer = {
    ...offer,
    id: 3,
    title: 'Asistente administrativo',
    status: 'CERRADA',
    publishedAt: '2026-12-13T10:00:00'
  } as EmployerJobOffer;

  const application = {
    id: 1,
    workerId: 3,
    jobOfferId: 1,
    workerFirstName: 'José',
    workerLastName: 'Quispe',
    jobTitle: 'Desarrollador Java',
    status: 'PENDIENTE',
    employmentType: 'FORMAL',
    applicationDate: '2026-12-11T10:00:00'
  } as Application;

  const secondApplication = {
    ...application,
    id: 2,
    workerId: 4,
    jobOfferId: 2,
    workerFirstName: 'Ana',
    workerLastName: 'Huaman',
    status: 'ACEPTADA',
    applicationDate: '2026-12-13T10:00:00'
  } as Application;

  const contract: Contract = {
    id: 1,
    applicationId: 1,
    workerId: 3,
    workerFirstName: 'José',
    workerLastName: 'Quispe',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Tiempo completo',
    status: 'ACTIVO',
    createdAt: '2026-12-14T10:00:00'
  };

  const secondContract: Contract = {
    ...contract,
    id: 2,
    applicationId: 2,
    workerId: 4,
    jobOfferId: 2,
    status: 'PENDIENTE'
  };

  const authService = {
    currentUser
  };

  const contextService = {
    loadContext: vi.fn()
  };

  const applicationService = {
    getApplicationsByJobOffer: vi.fn()
  };

  const contractService = {
    getMyEmployerContracts: vi.fn()
  };

  const defaultError =
    'No se pudo cargar el panel. Inténtalo nuevamente o revisa tu perfil.';

  function httpError(status: number) {

    return throwError(() =>
      new HttpErrorResponse({
        status,
        statusText: 'Error'
      })
    );

  }

  function genericError() {

    return throwError(() =>
      new Error('Error de prueba')
    );

  }

  beforeEach(() => {

    vi.resetAllMocks();

    currentUser.set(user);

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: [offer, secondOffer]
      })
    );

    applicationService.getApplicationsByJobOffer
      .mockImplementation((id: number) =>
        of(
          id === 1
            ? [application]
            : [secondApplication]
        )
      );

    contractService.getMyEmployerContracts
      .mockReturnValue(
        of([contract, secondContract])
      );

    TestBed.configureTestingModule({
      imports: [EmployerDashboard],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService
        },
        {
          provide: EmployerContextService,
          useValue: contextService
        },
        {
          provide: ApplicationService,
          useValue: applicationService
        },
        {
          provide: ContractService,
          useValue: contractService
        }
      ]
    });

    const fixture = TestBed.createComponent(
      EmployerDashboard
    );

    component = fixture.componentInstance;

  });

  // ==========================================
  // INICIALIZACION
  // ==========================================

  it('should create the component', () => {

    expect(component).toBeTruthy();

  });

  it('should initialize with default state', () => {

    expect(component.profile()).toBeNull();
    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([]);
    expect(component.contracts()).toEqual([]);
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');

  });

  it('should load dashboard information on initialization', () => {

    component.ngOnInit();

    expect(contextService.loadContext)
      .toHaveBeenCalledTimes(1);

    expect(contractService.getMyEmployerContracts)
      .toHaveBeenCalledTimes(1);

    expect(component.loading()).toBe(false);

  });

  it('should initialize the current date', () => {

    const expected = new Intl.DateTimeFormat(
      'es-PE',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    ).format(new Date());

    expect(component.currentDate).toBe(expected);

  });

  // ==========================================
  // INFORMACION DEL USUARIO
  // ==========================================

  it('should expose the authenticated user', () => {

    expect(component.user()).toEqual(user);

  });

  it('should return the authenticated user full name', () => {

    expect(component.userName())
      .toBe('Carlos Quispe');

  });

  it('should return a default user name', () => {

    currentUser.set(null);

    expect(component.userName())
      .toBe('Empleador');

  });

  it('should react to authenticated user changes', () => {

    expect(component.userName())
      .toBe('Carlos Quispe');

    currentUser.set({
      ...user,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    expect(component.userName())
      .toBe('Ana Huaman');

  });

  // ==========================================
  // NOMBRE DEL EMPLEADOR
  // ==========================================

  it('should return the company name', () => {

    component.profile.set(profile);

    expect(component.employerName())
      .toBe('Tech Apurimac');

  });

  it('should trim the company name', () => {

    component.profile.set({
      ...profile,
      companyName: '  Tech Apurimac  '
    });

    expect(component.employerName())
      .toBe('Tech Apurimac');

  });

  it('should return the user name without a profile', () => {

    component.profile.set(null);

    expect(component.employerName())
      .toBe('Carlos Quispe');

  });

  it.each([
    null,
    '',
    '   '
  ])(
    'should return the user name for an empty company name %#',
    companyName => {

      component.profile.set({
        ...profile,
        companyName
      });

      expect(component.employerName())
        .toBe('Carlos Quispe');

    }
  );

  it('should return a default employer name without user or profile', () => {

    currentUser.set(null);
    component.profile.set(null);

    expect(component.employerName())
      .toBe('Empleador');

  });

  it('should react to company name changes', () => {

    component.profile.set(profile);

    expect(component.employerName())
      .toBe('Tech Apurimac');

    component.profile.set({
      ...profile,
      companyName: 'Nueva Empresa'
    });

    expect(component.employerName())
      .toBe('Nueva Empresa');

  });

  // ==========================================
  // OFERTAS ACTIVAS
  // ==========================================

  it('should return zero active offers initially', () => {

    expect(component.activeJobOffers()).toBe(0);

  });

  it('should count only active offers', () => {

    component.jobOffers.set([
      offer,
      secondOffer,
      thirdOffer
    ]);

    expect(component.activeJobOffers()).toBe(1);

  });

  it('should count multiple active offers', () => {

    component.jobOffers.set([
      offer,
      {
        ...secondOffer,
        status: 'ACTIVA'
      },
      thirdOffer
    ]);

    expect(component.activeJobOffers()).toBe(2);

  });

  it('should return zero when no offers are active', () => {

    component.jobOffers.set([
      secondOffer,
      thirdOffer
    ]);

    expect(component.activeJobOffers()).toBe(0);

  });

  it('should recalculate active offers after changes', () => {

    component.jobOffers.set([offer]);

    expect(component.activeJobOffers()).toBe(1);

    component.jobOffers.set([
      {
        ...offer,
        status: 'CERRADA'
      }
    ]);

    expect(component.activeJobOffers()).toBe(0);

  });

  // ==========================================
  // POSTULACIONES PENDIENTES
  // ==========================================

  it('should return zero pending applications initially', () => {

    expect(component.pendingApplications()).toBe(0);

  });

  it('should count only pending applications', () => {

    component.applications.set([
      application,
      secondApplication,
      {
        ...application,
        id: 3,
        status: 'RECHAZADA'
      },
      {
        ...application,
        id: 4,
        status: 'CANCELADA'
      }
    ]);

    expect(component.pendingApplications()).toBe(1);

  });

  it('should count multiple pending applications', () => {

    component.applications.set([
      application,
      {
        ...secondApplication,
        status: 'PENDIENTE'
      }
    ]);

    expect(component.pendingApplications()).toBe(2);

  });

  it('should return zero when no applications are pending', () => {

    component.applications.set([
      secondApplication,
      {
        ...application,
        status: 'RECHAZADA'
      }
    ]);

    expect(component.pendingApplications()).toBe(0);

  });

  it('should recalculate pending applications after changes', () => {

    component.applications.set([application]);

    expect(component.pendingApplications()).toBe(1);

    component.applications.set([
      {
        ...application,
        status: 'ACEPTADA'
      }
    ]);

    expect(component.pendingApplications()).toBe(0);

  });

  // ==========================================
  // OFERTAS RECIENTES
  // ==========================================

  it('should return an empty recent offer list', () => {

    expect(component.recentJobOffers()).toEqual([]);

  });

  it('should return a single recent offer', () => {

    component.jobOffers.set([offer]);

    expect(component.recentJobOffers()).toEqual([
      offer
    ]);

  });

  it('should sort recent offers from newest to oldest', () => {

    component.jobOffers.set([
      offer,
      thirdOffer,
      secondOffer
    ]);

    expect(component.recentJobOffers()).toEqual([
      thirdOffer,
      secondOffer,
      offer
    ]);

  });

  it('should limit recent offers to four items', () => {

    const offers: EmployerJobOffer[] =
      Array.from({ length: 6 }, (_, index) => ({
        ...offer,
        id: index + 1,
        publishedAt:
          `2026-12-${String(index + 1).padStart(2, '0')}T10:00:00`
      }));

    component.jobOffers.set(offers);

    expect(component.recentJobOffers())
      .toHaveLength(4);

    expect(
      component.recentJobOffers().map(item => item.id)
    ).toEqual([6, 5, 4, 3]);

  });

  it('should not modify the original offer order', () => {

    const offers = [
      offer,
      secondOffer,
      thirdOffer
    ];

    component.jobOffers.set(offers);

    component.recentJobOffers();

    expect(component.jobOffers()).toEqual([
      offer,
      secondOffer,
      thirdOffer
    ]);

  });

  it('should update recent offers when new offers arrive', () => {

    component.jobOffers.set([offer]);

    expect(component.recentJobOffers()[0])
      .toEqual(offer);

    component.jobOffers.set([
      offer,
      secondOffer
    ]);

    expect(component.recentJobOffers()[0])
      .toEqual(secondOffer);

  });

  // ==========================================
  // POSTULACIONES RECIENTES
  // ==========================================

  it('should return an empty recent application list', () => {

    expect(component.recentApplications())
      .toEqual([]);

  });

  it('should return a single recent application', () => {

    component.applications.set([application]);

    expect(component.recentApplications())
      .toEqual([application]);

  });

  it('should sort recent applications from newest to oldest', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    expect(component.recentApplications())
      .toEqual([
        secondApplication,
        application
      ]);

  });

  it('should limit recent applications to five items', () => {

    const applications: Application[] =
      Array.from({ length: 7 }, (_, index) => ({
        ...application,
        id: index + 1,
        applicationDate:
          `2026-12-${String(index + 1).padStart(2, '0')}T10:00:00`
      }));

    component.applications.set(applications);

    expect(component.recentApplications())
      .toHaveLength(5);

    expect(
      component.recentApplications()
        .map(item => item.id)
    ).toEqual([7, 6, 5, 4, 3]);

  });

  it('should not modify the original application order', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.recentApplications();

    expect(component.applications()).toEqual([
      application,
      secondApplication
    ]);

  });

  it('should update recent applications when new applications arrive', () => {

    component.applications.set([application]);

    expect(component.recentApplications()[0])
      .toEqual(application);

    component.applications.set([
      application,
      secondApplication
    ]);

    expect(component.recentApplications()[0])
      .toEqual(secondApplication);

  });

  // ==========================================
  // INDICADORES DEL DASHBOARD
  // ==========================================

  it('should expose three dashboard metrics', () => {

    expect(component.metrics()).toHaveLength(3);

  });

  it('should initialize all metrics with zero values', () => {

    expect(
      component.metrics().map(metric => metric.value)
    ).toEqual([0, 0, 0]);

  });

  it('should expose the active offers metric', () => {

    component.jobOffers.set([
      offer,
      secondOffer,
      thirdOffer
    ]);

    expect(component.metrics()[0]).toEqual({
      title: 'Ofertas activas',
      value: 1,
      description: 'Publicadas y disponibles',
      route: '/employer/job-offers',
      icon: 'offers',
      color: 'blue'
    });

  });

  it('should expose the applications metric', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    expect(component.metrics()[1]).toEqual({
      title: 'Postulaciones',
      value: 2,
      description: '1 pendientes de revisión',
      route: '/employer/applications',
      icon: 'applications',
      color: 'purple'
    });

  });

  it('should expose the contracts metric', () => {

    component.contracts.set([
      contract,
      secondContract
    ]);

    expect(component.metrics()[2]).toEqual({
      title: 'Contratos',
      value: 2,
      description: '1 activos',
      route: '/employer/contracts',
      icon: 'contracts',
      color: 'green'
    });

  });

  it('should count only active contracts in the description', () => {

    component.contracts.set([
      contract,
      secondContract,
      {
        ...contract,
        id: 3,
        status: 'FINALIZADO'
      },
      {
        ...contract,
        id: 4,
        status: 'CANCELADO'
      }
    ]);

    expect(component.metrics()[2].value)
      .toBe(4);

    expect(component.metrics()[2].description)
      .toBe('1 activos');

  });

  it('should handle multiple active contracts', () => {

    component.contracts.set([
      contract,
      {
        ...secondContract,
        status: 'ACTIVO'
      }
    ]);

    expect(component.metrics()[2].description)
      .toBe('2 activos');

  });

  it('should handle contracts without active status', () => {

    component.contracts.set([
      secondContract,
      {
        ...contract,
        status: 'FINALIZADO'
      }
    ]);

    expect(component.metrics()[2].description)
      .toBe('0 activos');

  });

  it('should recalculate metrics after data changes', () => {

    expect(
      component.metrics().map(metric => metric.value)
    ).toEqual([0, 0, 0]);

    component.jobOffers.set([offer]);

    component.applications.set([
      application,
      secondApplication
    ]);

    component.contracts.set([contract]);

    expect(
      component.metrics().map(metric => metric.value)
    ).toEqual([1, 2, 1]);

  });

  it('should expose the correct metric routes', () => {

    expect(
      component.metrics().map(metric => metric.route)
    ).toEqual([
      '/employer/job-offers',
      '/employer/applications',
      '/employer/contracts'
    ]);

  });

  // ==========================================
  // CARGA DEL DASHBOARD
  // ==========================================

  it('should load the employer profile', () => {

    component.loadDashboard();

    expect(component.profile()).toEqual(profile);

  });

  it('should load employer offers', () => {

    component.loadDashboard();

    expect(component.jobOffers()).toEqual([
      offer,
      secondOffer
    ]);

  });

  it('should request applications for each offer', () => {

    component.loadDashboard();

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledTimes(2);

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledWith(1);

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledWith(2);

  });

  it('should combine applications from different offers', () => {

    component.loadDashboard();

    expect(component.applications()).toEqual([
      application,
      secondApplication
    ]);

  });

  it('should load employer contracts', () => {

    component.loadDashboard();

    expect(contractService.getMyEmployerContracts)
      .toHaveBeenCalledTimes(1);

    expect(component.contracts()).toEqual([
      contract,
      secondContract
    ]);

  });

  it('should complete dashboard loading successfully', () => {

    component.loadDashboard();

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');

  });

  it('should calculate metrics using loaded data', () => {

    component.loadDashboard();

    expect(component.activeJobOffers()).toBe(1);
    expect(component.pendingApplications()).toBe(1);

    expect(
      component.metrics().map(metric => metric.value)
    ).toEqual([1, 2, 2]);

  });

  it('should handle employers without offers', () => {

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: []
      })
    );

    component.loadDashboard();

    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([]);

    expect(
      applicationService.getApplicationsByJobOffer
    ).not.toHaveBeenCalled();

    expect(contractService.getMyEmployerContracts)
      .toHaveBeenCalledTimes(1);

    expect(component.loading()).toBe(false);

  });

  it('should handle offers without applications', () => {

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(of([]));

    component.loadDashboard();

    expect(component.applications()).toEqual([]);

    expect(component.pendingApplications()).toBe(0);

    expect(component.loading()).toBe(false);

  });

  it('should handle employers without contracts', () => {

    contractService.getMyEmployerContracts
      .mockReturnValue(of([]));

    component.loadDashboard();

    expect(component.contracts()).toEqual([]);

    expect(component.metrics()[2].value).toBe(0);

    expect(component.loading()).toBe(false);

  });

  it('should handle a dashboard without business data', () => {

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: []
      })
    );

    contractService.getMyEmployerContracts
      .mockReturnValue(of([]));

    component.loadDashboard();

    expect(
      component.metrics().map(metric => metric.value)
    ).toEqual([0, 0, 0]);

    expect(component.loading()).toBe(false);

  });

  it('should clear previous dashboard errors', () => {

    component.error.set('Error anterior');

    component.loadDashboard();

    expect(component.error()).toBe('');

  });

  it('should track context loading progress', () => {

    const response = new Subject<{
      profile: EmployerProfile;
      jobOffers: EmployerJobOffer[];
    }>();

    contextService.loadContext.mockReturnValue(
      response
    );

    component.loadDashboard();

    expect(component.loading()).toBe(true);

    expect(contractService.getMyEmployerContracts)
      .not.toHaveBeenCalled();

    response.next({
      profile,
      jobOffers: [offer]
    });

    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.profile()).toEqual(profile);

  });

  it('should wait for contract loading to finish', () => {

    const response = new Subject<Contract[]>();

    contractService.getMyEmployerContracts
      .mockReturnValue(response);

    component.loadDashboard();

    expect(component.loading()).toBe(true);

    response.next([contract]);

    expect(component.loading()).toBe(true);

    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.contracts()).toEqual([
      contract
    ]);

  });

  it('should wait for application loading to finish', () => {

    const response = new Subject<Application[]>();

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: [offer]
      })
    );

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(response);

    component.loadDashboard();

    expect(component.loading()).toBe(true);

    response.next([application]);
    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.applications()).toEqual([
      application
    ]);

  });

  it('should replace old dashboard data after reloading', () => {

    component.loadDashboard();

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: []
      })
    );

    contractService.getMyEmployerContracts
      .mockReturnValue(of([]));

    component.loadDashboard();

    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([]);
    expect(component.contracts()).toEqual([]);

  });

  // ==========================================
  // MANEJO DE ERRORES
  // ==========================================

  const loadingErrors = [
    {
      status: 401,
      message: 'Tu sesión ha expirado. Inicia sesión nuevamente.'
    },
    {
      status: 403,
      message: 'No tienes permiso para consultar esta información.'
    },
    {
      status: 0,
      message: 'No se pudo establecer conexión con el servidor.'
    },
    {
      status: 404,
      message: defaultError
    },
    {
      status: 500,
      message: defaultError
    }
  ];

  it.each(loadingErrors)(
    'should handle context HTTP error $status',
    ({ status, message }) => {

      contextService.loadContext.mockReturnValue(
        httpError(status)
      );

      component.loadDashboard();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

      expect(
        applicationService.getApplicationsByJobOffer
      ).not.toHaveBeenCalled();

      expect(contractService.getMyEmployerContracts)
        .not.toHaveBeenCalled();

    }
  );

  it.each(loadingErrors)(
    'should handle application HTTP error $status',
    ({ status, message }) => {

      applicationService.getApplicationsByJobOffer
        .mockReturnValue(httpError(status));

      component.loadDashboard();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

    }
  );

  it.each(loadingErrors)(
    'should handle contract HTTP error $status',
    ({ status, message }) => {

      contractService.getMyEmployerContracts
        .mockReturnValue(httpError(status));

      component.loadDashboard();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

    }
  );

  it('should handle generic context errors', () => {

    contextService.loadContext.mockReturnValue(
      genericError()
    );

    component.loadDashboard();

    expect(component.error()).toBe(defaultError);
    expect(component.loading()).toBe(false);

  });

  it('should handle generic application errors', () => {

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(genericError());

    component.loadDashboard();

    expect(component.error()).toBe(defaultError);
    expect(component.loading()).toBe(false);

  });

  it('should handle generic contract errors', () => {

    contractService.getMyEmployerContracts
      .mockReturnValue(genericError());

    component.loadDashboard();

    expect(component.error()).toBe(defaultError);
    expect(component.loading()).toBe(false);

  });

  it('should recover after a failed dashboard request', () => {

    contextService.loadContext.mockReturnValue(
      httpError(500)
    );

    component.loadDashboard();

    expect(component.error()).toBe(defaultError);

    contextService.loadContext.mockReturnValue(
      of({
        profile,
        jobOffers: [offer]
      })
    );

    component.loadDashboard();

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);

    expect(component.profile()).toEqual(profile);

  });

  // ==========================================
  // FORMATEO DE SALARIOS
  // ==========================================

  it('should display negotiable salary for null values', () => {

    expect(component.formatSalary(null))
      .toBe('A convenir');

  });

  it.each([
    0,
    0.01,
    100,
    1500,
    1500.50,
    2500.75,
    99999999.99
  ])(
    'should format salary %s in Peruvian soles',
    salary => {

      const expected = new Intl.NumberFormat(
        'es-PE',
        {
          style: 'currency',
          currency: 'PEN',
          maximumFractionDigits: 2
        }
      ).format(salary);

      expect(component.formatSalary(salary))
        .toBe(expected);

    }
  );

  // ==========================================
  // FORMATEO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-14T10:00:00',
    '2026-01-01T12:00:00',
    '2027-06-15T08:30:00'
  ])(
    'should format valid date %s',
    date => {

      const expected = new Intl.DateTimeFormat(
        'es-PE',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }
      ).format(new Date(date));

      expect(component.formatDate(date))
        .toBe(expected);

    }
  );

  it.each([
    '',
    'invalid-date',
    'fecha incorrecta',
    '2026-99-99'
  ])(
    'should handle invalid date "%s"',
    date => {

      expect(component.formatDate(date))
        .toBe('Fecha no disponible');

    }
  );

  // ==========================================
  // INICIALES
  // ==========================================

  it.each([
    ['Carlos Quispe', 'CQ'],
    ['  Carlos   Quispe  ', 'CQ'],
    ['Ana', 'A'],
    ['Juan Carlos Perez', 'JC'],
    ['ana huaman', 'AH'],
    ['José Pérez', 'JP'],
    ['Ángel Ñahui', 'ÁÑ'],
    ['', 'J'],
    ['   ', 'J']
  ])(
    'should generate initials for "%s"',
    (name, expected) => {

      expect(component.getInitials(name))
        .toBe(expected);

    }
  );

});