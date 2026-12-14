import { signal } from '@angular/core';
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

import { Dashboard } from './dashboard';

import { AuthService } from '../../../../core/services/auth.service';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { WorkerProfileService } from '../../../../core/services/worker-profile.service';
import { ContractService } from '../../../../core/services/contract.service';

import { LoginResponse } from '../../../../core/models/auth.model';
import { JobOffer } from '../../../../core/models/job-offer.model';
import { Application } from '../../../../core/models/application.model';
import { WorkerProfile } from '../../../../core/models/worker-profile.model';
import { Contract } from '../../../../core/models/contract.model';

describe('Dashboard del trabajador', () => {

  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  // ==========================================
  // DATOS DE PRUEBA
  // ==========================================

  const authenticatedUser: LoginResponse = {
    token: 'test-token',
    tokenType: 'Bearer',
    userId: 3,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@jobi.com',
    roles: ['TRABAJADOR']
  };

  const jobOffer: JobOffer = {
    id: 1,
    employerId: 10,
    companyName: 'Tech Apurimac',
    title: 'Desarrollador Java',
    description: 'Desarrollo de aplicaciones web',
    category: 'Tecnologia',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'Tiempo completo',
    salary: 1500,
    salaryType: 'MENSUAL',
    publishedAt: '2026-12-14T10:00:00',
    deadline: '2027-01-15',
    status: 'ACTIVA'
  };

  const application: Application = {
    id: 1,
    workerId: 3,
    jobOfferId: 1,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    occupation: 'Desarrollador de software',
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    skillsSnapshot: 'Java, Angular, MySQL',
    experienceSnapshot: 'Dos años de experiencia',
    availabilitySnapshot: 'Tiempo completo',
    employmentType: 'FORMAL',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T10:00:00',
    cvAvailable: true,
    cvFileName: 'cv-carlos.pdf',
    message: 'Estoy interesado en la oferta.'
  };

  const workerProfile: WorkerProfile = {
    id: 1,
    userId: 3,
    occupation: 'Desarrollador de software',
    description: 'Estudiante de ingenieria informatica',
    skills: 'Java, Angular, MySQL',
    experience: 'Dos años de experiencia',
    practicalExperience: 'Desarrollo web',
    location: 'Abancay',
    availability: 'TIEMPO_COMPLETO',
    updatedAt: '2026-12-14T10:00:00'
  };

  const contract: Contract = {
    id: 1,
    applicationId: 1,
    workerId: 3,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Tiempo completo',
    status: 'PENDIENTE',
    createdAt: '2026-12-14T10:00:00'
  };

  const currentUser = signal<LoginResponse | null>(
    authenticatedUser
  );

  const authServiceMock = {
    currentUser: currentUser.asReadonly()
  };

  const jobOfferServiceMock = {
    getJobOffers: vi.fn()
  };

  const applicationServiceMock = {
    getMyApplications: vi.fn()
  };

  const workerProfileServiceMock = {
    getMyProfile: vi.fn()
  };

  const contractServiceMock = {
    getMyWorkerContracts: vi.fn()
  };

  function createOffer(
    changes: Partial<JobOffer> = {}
  ): JobOffer {
    return { ...jobOffer, ...changes };
  }

  function createApplication(
    changes: Partial<Application> = {}
  ): Application {
    return { ...application, ...changes };
  }

  function createProfile(
    changes: Partial<WorkerProfile> = {}
  ): WorkerProfile {
    return { ...workerProfile, ...changes };
  }

  function createContract(
    changes: Partial<Contract> = {}
  ): Contract {
    return { ...contract, ...changes };
  }

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({
        status,
        error: { message: 'Error de prueba' }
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

  function finishLoading(): void {
    component.loading.set(false);
    component.loadingApplications.set(false);
    component.loadingProfile.set(false);
    component.loadingContracts.set(false);
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    currentUser.set({ ...authenticatedUser });

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(of([createOffer()]));

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([createApplication()]));

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(of(createProfile()));

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([createContract()]));

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: JobOfferService,
          useValue: jobOfferServiceMock
        },
        {
          provide: ApplicationService,
          useValue: applicationServiceMock
        },
        {
          provide: WorkerProfileService,
          useValue: workerProfileServiceMock
        },
        {
          provide: ContractService,
          useValue: contractServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create the dashboard', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the authenticated user', () => {
    expect(component.user()).toEqual(authenticatedUser);
  });

  it('should display the worker first name', () => {
    expect(component.userName()).toBe('Carlos');
  });

  it('should display default name without authentication', () => {
    currentUser.set(null);
    expect(component.userName()).toBe('Trabajador');
  });

  it('should react to user changes', () => {
    currentUser.set({
      ...authenticatedUser,
      firstName: 'Ana'
    });

    expect(component.userName()).toBe('Ana');
  });

  it('should format the current date in Spanish', () => {

    const expected = new Intl.DateTimeFormat('es-PE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date());

    expect(component.currentDate).toBe(expected);
  });

  it('should initialize empty data collections', () => {
    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([]);
    expect(component.contracts()).toEqual([]);
    expect(component.profile()).toBeNull();
  });

  it('should initialize all loading indicators', () => {
    expect(component.loading()).toBe(true);
    expect(component.loadingApplications()).toBe(true);
    expect(component.loadingProfile()).toBe(true);
    expect(component.loadingContracts()).toBe(true);
    expect(component.refreshing()).toBe(true);
  });

  it('should initialize without errors', () => {
    expect(component.error()).toBe('');
    expect(component.applicationsError()).toBe('');
    expect(component.profileError()).toBe('');
    expect(component.contractsError()).toBe('');
  });

  it('should initialize profile flags as false', () => {
    expect(component.profileNotRegistered()).toBe(false);
    expect(component.profileRequiredForApplications())
      .toBe(false);
  });

  // ==========================================
  // 2. ACTUALIZACION DEL DASHBOARD
  // ==========================================

  it('should refresh dashboard during initialization', () => {

    const refresh = vi.spyOn(
      component,
      'refreshDashboard'
    );

    component.ngOnInit();

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('should load all four dashboard resources', () => {

    component.refreshDashboard();

    expect(jobOfferServiceMock.getJobOffers)
      .toHaveBeenCalledTimes(1);

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(1);

    expect(workerProfileServiceMock.getMyProfile)
      .toHaveBeenCalledTimes(1);

    expect(contractServiceMock.getMyWorkerContracts)
      .toHaveBeenCalledTimes(1);
  });

  it('should populate all dashboard resources', () => {

    component.refreshDashboard();

    expect(component.jobOffers()).toEqual([jobOffer]);
    expect(component.applications()).toEqual([application]);
    expect(component.profile()).toEqual(workerProfile);
    expect(component.contracts()).toEqual([contract]);

    expect(component.refreshing()).toBe(false);
  });

  it('should reload resources on subsequent refresh', () => {

    component.refreshDashboard();
    component.refreshDashboard();

    expect(jobOfferServiceMock.getJobOffers)
      .toHaveBeenCalledTimes(2);

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(2);

    expect(workerProfileServiceMock.getMyProfile)
      .toHaveBeenCalledTimes(2);

    expect(contractServiceMock.getMyWorkerContracts)
      .toHaveBeenCalledTimes(2);
  });

  it('should stop refreshing when all requests finish', () => {

    finishLoading();

    expect(component.refreshing()).toBe(false);
  });

  it.each([
    'loading',
    'loadingApplications',
    'loadingProfile',
    'loadingContracts'
  ] as const)(
    'should remain refreshing while %s is true',
    loadingSignal => {

      finishLoading();

      component[loadingSignal].set(true);

      expect(component.refreshing()).toBe(true);

      component[loadingSignal].set(false);

      expect(component.refreshing()).toBe(false);
    }
  );

  it('should load other resources when one request fails', () => {

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(httpError(500));

    component.refreshDashboard();

    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([application]);
    expect(component.profile()).toEqual(workerProfile);
    expect(component.contracts()).toEqual([contract]);
    expect(component.refreshing()).toBe(false);
  });

  // ==========================================
  // 3. CARGA DE OFERTAS LABORALES
  // ==========================================

  it('should load active job offers', () => {

    component.loadJobOffers();

    expect(component.jobOffers()).toEqual([jobOffer]);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should exclude paused and closed offers', () => {

    jobOfferServiceMock.getJobOffers.mockReturnValue(
      of([
        createOffer({ id: 1, status: 'ACTIVA' }),
        createOffer({ id: 2, status: 'PAUSADA' }),
        createOffer({ id: 3, status: 'CERRADA' }),
        createOffer({ id: 4, status: 'ACTIVA' })
      ])
    );

    component.loadJobOffers();

    expect(component.jobOffers().map(item => item.id))
      .toEqual([1, 4]);

    expect(component.totalJobOffers()).toBe(2);
  });

  it('should return an empty list without active offers', () => {

    jobOfferServiceMock.getJobOffers.mockReturnValue(
      of([
        createOffer({ status: 'CERRADA' }),
        createOffer({ id: 2, status: 'PAUSADA' })
      ])
    );

    component.loadJobOffers();

    expect(component.jobOffers()).toEqual([]);
    expect(component.totalJobOffers()).toBe(0);
  });

  it('should handle an empty offers response', () => {

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(of([]));

    component.loadJobOffers();

    expect(component.jobOffers()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('should indicate loading while offers are pending', () => {

    const response = new Subject<JobOffer[]>();

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(response);

    component.loading.set(false);
    component.error.set('Error anterior');

    component.loadJobOffers();

    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');

    response.next([jobOffer]);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.jobOffers()).toEqual([jobOffer]);
  });

  it.each([0, 400, 401, 403, 404, 500])(
    'should handle job offers HTTP error %i',
    status => {

      component.jobOffers.set([jobOffer]);

      jobOfferServiceMock.getJobOffers
        .mockReturnValue(httpError(status));

      component.loadJobOffers();

      expect(component.jobOffers()).toEqual([]);
      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar las oportunidades laborales.'
      );
    }
  );

  it('should recover offers after a failed request', () => {

    jobOfferServiceMock.getJobOffers
      .mockReturnValueOnce(httpError(500));

    component.loadJobOffers();

    expect(component.error()).not.toBe('');

    component.loadJobOffers();

    expect(component.error()).toBe('');
    expect(component.jobOffers()).toEqual([jobOffer]);
  });

  // ==========================================
  // 4. ESTADISTICAS DE OFERTAS
  // ==========================================

  it('should count available offers', () => {

    component.jobOffers.set([
      createOffer({ id: 1 }),
      createOffer({ id: 2 }),
      createOffer({ id: 3 })
    ]);

    expect(component.totalJobOffers()).toBe(3);
  });

  it('should return no recent offers initially', () => {
    expect(component.recentJobOffers()).toEqual([]);
  });

  it('should sort recent offers by publication date', () => {

    component.jobOffers.set([
      createOffer({
        id: 1,
        publishedAt: '2026-12-10T10:00:00'
      }),
      createOffer({
        id: 2,
        publishedAt: '2026-12-14T10:00:00'
      }),
      createOffer({
        id: 3,
        publishedAt: '2026-12-12T10:00:00'
      })
    ]);

    expect(component.recentJobOffers().map(item => item.id))
      .toEqual([2, 3, 1]);
  });

  it('should limit recent offers to three records', () => {

    component.jobOffers.set(
      [1, 2, 3, 4, 5].map(id =>
        createOffer({
          id,
          publishedAt: `2026-12-0${id}T10:00:00`
        })
      )
    );

    expect(component.recentJobOffers().map(item => item.id))
      .toEqual([5, 4, 3]);

    expect(component.totalJobOffers()).toBe(5);
  });

  it('should not mutate the original offers order', () => {

    const offers = [
      createOffer({
        id: 1,
        publishedAt: '2026-12-01T10:00:00'
      }),
      createOffer({
        id: 2,
        publishedAt: '2026-12-14T10:00:00'
      })
    ];

    component.jobOffers.set(offers);

    expect(component.recentJobOffers().map(item => item.id))
      .toEqual([2, 1]);

    expect(component.jobOffers().map(item => item.id))
      .toEqual([1, 2]);
  });

  // ==========================================
  // 5. CARGA DE POSTULACIONES
  // ==========================================

  it('should load worker applications', () => {

    component.loadApplications();

    expect(component.applications()).toEqual([application]);
    expect(component.loadingApplications()).toBe(false);
    expect(component.applicationsError()).toBe('');
    expect(component.profileRequiredForApplications())
      .toBe(false);
  });

  it('should handle empty applications', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([]));

    component.loadApplications();

    expect(component.totalApplications()).toBe(0);
    expect(component.loadingApplications()).toBe(false);
  });

  it('should reset previous application errors when loading', () => {

    const response = new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValue(response);

    component.applicationsError.set('Error anterior');
    component.profileRequiredForApplications.set(true);

    component.loadApplications();

    expect(component.loadingApplications()).toBe(true);
    expect(component.applicationsError()).toBe('');
    expect(component.profileRequiredForApplications())
      .toBe(false);

    response.next([application]);
    response.complete();

    expect(component.loadingApplications()).toBe(false);
  });

  it('should require a professional profile after HTTP 404', () => {

    component.applications.set([application]);

    applicationServiceMock.getMyApplications
      .mockReturnValue(httpError(404));

    component.loadApplications();

    expect(component.applications()).toEqual([]);
    expect(component.loadingApplications()).toBe(false);
    expect(component.profileRequiredForApplications())
      .toBe(true);

    expect(component.applicationsError()).toBe('');
  });

  it.each([0, 400, 401, 403, 409, 500])(
    'should handle applications HTTP error %i',
    status => {

      component.applications.set([application]);

      applicationServiceMock.getMyApplications
        .mockReturnValue(httpError(status));

      component.loadApplications();

      expect(component.applications()).toEqual([]);
      expect(component.loadingApplications()).toBe(false);

      expect(component.profileRequiredForApplications())
        .toBe(false);

      expect(component.applicationsError()).toBe(
        'No se pudieron cargar tus postulaciones.'
      );
    }
  );

  it('should recover applications after profile registration', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(httpError(404));

    component.loadApplications();

    expect(component.profileRequiredForApplications())
      .toBe(true);

    component.loadApplications();

    expect(component.profileRequiredForApplications())
      .toBe(false);

    expect(component.applications()).toEqual([application]);
  });

  // ==========================================
  // 6. ESTADISTICAS DE POSTULACIONES
  // ==========================================

  it('should initialize application counters to zero', () => {

    expect(component.totalApplications()).toBe(0);
    expect(component.pendingApplications()).toBe(0);
    expect(component.acceptedApplications()).toBe(0);
    expect(component.rejectedApplications()).toBe(0);
    expect(component.cancelledApplications()).toBe(0);
  });

  it.each([
    ['PENDIENTE', 'pendingApplications'],
    ['ACEPTADA', 'acceptedApplications'],
    ['RECHAZADA', 'rejectedApplications'],
    ['CANCELADA', 'cancelledApplications']
  ] as const)(
    'should count applications with status %s',
    (status, counter) => {

      component.applications.set([
        createApplication({ status })
      ]);

      expect(component[counter]()).toBe(1);
      expect(component.totalApplications()).toBe(1);
    }
  );

  it('should classify applications independently', () => {

    component.applications.set([
      createApplication({ id: 1, status: 'PENDIENTE' }),
      createApplication({ id: 2, status: 'PENDIENTE' }),
      createApplication({ id: 3, status: 'ACEPTADA' }),
      createApplication({ id: 4, status: 'RECHAZADA' }),
      createApplication({ id: 5, status: 'CANCELADA' })
    ]);

    expect(component.totalApplications()).toBe(5);
    expect(component.pendingApplications()).toBe(2);
    expect(component.acceptedApplications()).toBe(1);
    expect(component.rejectedApplications()).toBe(1);
    expect(component.cancelledApplications()).toBe(1);
  });

  it('should calculate application summary percentages', () => {

    component.applications.set([
      createApplication({ id: 1, status: 'PENDIENTE' }),
      createApplication({ id: 2, status: 'PENDIENTE' }),
      createApplication({ id: 3, status: 'ACEPTADA' }),
      createApplication({ id: 4, status: 'RECHAZADA' }),
      createApplication({ id: 5, status: 'CANCELADA' })
    ]);

    expect(component.applicationStatusSummary()).toEqual([
      {
        name: 'Pendientes',
        count: 2,
        color: 'pending',
        percentage: 40
      },
      {
        name: 'Aceptadas',
        count: 1,
        color: 'accepted',
        percentage: 20
      },
      {
        name: 'Rechazadas',
        count: 1,
        color: 'rejected',
        percentage: 20
      },
      {
        name: 'Canceladas',
        count: 1,
        color: 'cancelled',
        percentage: 20
      }
    ]);
  });

  it('should calculate zero percentages without applications', () => {

    const summary = component.applicationStatusSummary();

    expect(summary).toHaveLength(4);

    expect(summary.every(item =>
      item.count === 0 && item.percentage === 0
    )).toBe(true);
  });

  it('should update statistics when applications change', () => {

    component.applications.set([
      createApplication({ status: 'PENDIENTE' })
    ]);

    expect(component.pendingApplications()).toBe(1);

    component.applications.set([
      createApplication({ status: 'ACEPTADA' })
    ]);

    expect(component.pendingApplications()).toBe(0);
    expect(component.acceptedApplications()).toBe(1);
  });

  it('should return no recent applications initially', () => {
    expect(component.recentApplications()).toEqual([]);
  });

  it('should order and limit recent applications', () => {

    component.applications.set([
      createApplication({
        id: 1,
        applicationDate: '2026-12-01T10:00:00'
      }),
      createApplication({
        id: 2,
        applicationDate: '2026-12-14T10:00:00'
      }),
      createApplication({
        id: 3,
        applicationDate: '2026-12-12T10:00:00'
      }),
      createApplication({
        id: 4,
        applicationDate: '2026-12-13T10:00:00'
      })
    ]);

    expect(component.recentApplications().map(item => item.id))
      .toEqual([2, 4, 3]);

    expect(component.applications().map(item => item.id))
      .toEqual([1, 2, 3, 4]);
  });

  // ==========================================
  // 7. CARGA DEL PERFIL PROFESIONAL
  // ==========================================

  it('should load the professional profile', () => {

    component.loadProfile();

    expect(component.profile()).toEqual(workerProfile);
    expect(component.loadingProfile()).toBe(false);
    expect(component.profileError()).toBe('');
    expect(component.profileNotRegistered()).toBe(false);
  });

  it('should reset previous profile errors while loading', () => {

    const response = new Subject<WorkerProfile>();

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(response);

    component.profileError.set('Error anterior');
    component.profileNotRegistered.set(true);

    component.loadProfile();

    expect(component.loadingProfile()).toBe(true);
    expect(component.profileError()).toBe('');
    expect(component.profileNotRegistered()).toBe(false);

    response.next(workerProfile);
    response.complete();

    expect(component.profile()).toEqual(workerProfile);
    expect(component.loadingProfile()).toBe(false);
  });

  it('should identify a missing profile after HTTP 404', () => {

    component.profile.set(workerProfile);

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(httpError(404));

    component.loadProfile();

    expect(component.profile()).toBeNull();
    expect(component.loadingProfile()).toBe(false);
    expect(component.profileNotRegistered()).toBe(true);
    expect(component.profileError()).toBe('');
  });

  it.each([0, 400, 401, 403, 409, 500])(
    'should handle profile HTTP error %i',
    status => {

      component.profile.set(workerProfile);

      workerProfileServiceMock.getMyProfile
        .mockReturnValue(httpError(status));

      component.loadProfile();

      expect(component.profile()).toBeNull();
      expect(component.loadingProfile()).toBe(false);
      expect(component.profileNotRegistered()).toBe(false);

      expect(component.profileError()).toBe(
        'No se pudo cargar tu perfil profesional.'
      );
    }
  );

  it('should recover profile after a failed request', () => {

    workerProfileServiceMock.getMyProfile
      .mockReturnValueOnce(httpError(500));

    component.loadProfile();

    expect(component.profileError()).not.toBe('');

    component.loadProfile();

    expect(component.profileError()).toBe('');
    expect(component.profile()).toEqual(workerProfile);
  });

  // ==========================================
  // 8. COMPLETITUD DEL PERFIL
  // ==========================================

  it('should evaluate six professional profile fields', () => {

    expect(component.profileFields().map(item => item.name))
      .toEqual([
        'Ocupación',
        'Descripción profesional',
        'Habilidades',
        'Experiencia',
        'Ubicación',
        'Disponibilidad'
      ]);
  });

  it('should mark all fields incomplete without a profile', () => {

    expect(component.profileFields().every(
      item => !item.completed
    )).toBe(true);

    expect(component.completedFields()).toBe(0);
    expect(component.profilePercentage()).toBe(0);

    expect(component.profileStatus()).toBe(
      'Perfil sin completar'
    );
  });

  it('should mark a complete professional profile', () => {

    component.profile.set(workerProfile);

    expect(component.profileFields().every(
      item => item.completed
    )).toBe(true);

    expect(component.completedFields()).toBe(6);
    expect(component.profilePercentage()).toBe(100);
    expect(component.profileStatus()).toBe('Perfil completo');
  });

  it.each([
    'occupation',
    'description',
    'skills',
    'experience',
    'location',
    'availability'
  ] as const)(
    'should detect missing field %s',
    field => {

      component.profile.set(
        createProfile({ [field]: '' })
      );

      expect(component.completedFields()).toBe(5);
      expect(component.profilePercentage()).toBe(83);
      expect(component.profileStatus()).toBe('Casi completo');
    }
  );

  it.each([
    [0, 0, 'Perfil sin completar'],
    [1, 17, 'Perfil en progreso'],
    [2, 33, 'Perfil en progreso'],
    [3, 50, 'Perfil en progreso'],
    [4, 67, 'Perfil en progreso'],
    [5, 83, 'Casi completo'],
    [6, 100, 'Perfil completo']
  ] as const)(
    'should calculate completeness with %i fields',
    (completed, percentage, status) => {

      const fields = [
        'occupation',
        'description',
        'skills',
        'experience',
        'location',
        'availability'
      ] as const;

      const profile = createProfile();

      fields.forEach((field, index) => {
        profile[field] = index < completed ? 'Dato' : '';
      });

      component.profile.set(profile);

      expect(component.completedFields()).toBe(completed);
      expect(component.profilePercentage()).toBe(percentage);
      expect(component.profileStatus()).toBe(status);
    }
  );

  it('should not count practical experience as a separate field', () => {

    component.profile.set(
      createProfile({ practicalExperience: null })
    );

    expect(component.completedFields()).toBe(6);
    expect(component.profilePercentage()).toBe(100);
  });

  it('should treat whitespace-only profile fields as incomplete', () => {

    component.profile.set(
      createProfile({
        description: '   ',
        skills: '\t',
        experience: '\n'
      })
    );

    expect(component.completedFields()).toBe(3);
    expect(component.profilePercentage()).toBe(50);
  });

  it('should update completeness when profile changes', () => {

    component.profile.set(workerProfile);

    expect(component.profilePercentage()).toBe(100);

    component.profile.set(null);

    expect(component.profilePercentage()).toBe(0);
  });

  // ==========================================
  // 9. CARGA DE CONTRATOS LABORALES
  // ==========================================

  it('should load worker contracts', () => {

    component.loadContracts();

    expect(component.contracts()).toEqual([contract]);
    expect(component.loadingContracts()).toBe(false);
    expect(component.contractsError()).toBe('');
  });

  it('should handle an empty contracts response', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([]));

    component.loadContracts();

    expect(component.contracts()).toEqual([]);
    expect(component.totalContracts()).toBe(0);
    expect(component.loadingContracts()).toBe(false);
  });

  it('should reset previous contract errors while loading', () => {

    const response = new Subject<Contract[]>();

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(response);

    component.contractsError.set('Error anterior');

    component.loadContracts();

    expect(component.loadingContracts()).toBe(true);
    expect(component.contractsError()).toBe('');

    response.next([contract]);
    response.complete();

    expect(component.contracts()).toEqual([contract]);
    expect(component.loadingContracts()).toBe(false);
  });

  it.each([
    [
      401,
      'Tu sesión ha expirado. Inicia sesión nuevamente.'
    ],
    [
      403,
      'No tienes permiso para consultar los contratos.'
    ],
    [
      404,
      'No se encontró el recurso de contratos laborales.'
    ],
    [
      0,
      'No se pudo establecer conexión con el servidor.'
    ],
    [
      400,
      'No se pudieron cargar tus contratos laborales.'
    ],
    [
      409,
      'No se pudieron cargar tus contratos laborales.'
    ],
    [
      500,
      'No se pudieron cargar tus contratos laborales.'
    ]
  ] as const)(
    'should handle contracts HTTP error %i',
    (status, message) => {

      component.contracts.set([contract]);

      contractServiceMock.getMyWorkerContracts
        .mockReturnValue(httpError(status));

      component.loadContracts();

      expect(component.contracts()).toEqual([]);
      expect(component.loadingContracts()).toBe(false);
      expect(component.contractsError()).toBe(message);
    }
  );

  it('should recover contracts after a failed request', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValueOnce(httpError(500));

    component.loadContracts();

    expect(component.contractsError()).not.toBe('');

    component.loadContracts();

    expect(component.contractsError()).toBe('');
    expect(component.contracts()).toEqual([contract]);
  });

  // ==========================================
  // 10. ESTADISTICAS DE CONTRATOS
  // ==========================================

  it('should initialize all contract counters to zero', () => {

    expect(component.totalContracts()).toBe(0);
    expect(component.activeContracts()).toBe(0);
    expect(component.pendingContracts()).toBe(0);
    expect(component.completedContracts()).toBe(0);
    expect(component.cancelledContracts()).toBe(0);
  });

  it.each([
    ['ACTIVO', 'activeContracts'],
    ['PENDIENTE', 'pendingContracts'],
    ['FINALIZADO', 'completedContracts'],
    ['CANCELADO', 'cancelledContracts']
  ] as const)(
    'should count contracts with status %s',
    (status, counter) => {

      component.contracts.set([
        createContract({ status })
      ]);

      expect(component[counter]()).toBe(1);
      expect(component.totalContracts()).toBe(1);
    }
  );

  it('should classify all contract states independently', () => {

    component.contracts.set([
      createContract({ id: 1, status: 'ACTIVO' }),
      createContract({ id: 2, status: 'ACTIVO' }),
      createContract({ id: 3, status: 'PENDIENTE' }),
      createContract({ id: 4, status: 'FINALIZADO' }),
      createContract({ id: 5, status: 'CANCELADO' })
    ]);

    expect(component.totalContracts()).toBe(5);
    expect(component.activeContracts()).toBe(2);
    expect(component.pendingContracts()).toBe(1);
    expect(component.completedContracts()).toBe(1);
    expect(component.cancelledContracts()).toBe(1);
  });

  it('should generate contract status summary', () => {

    component.contracts.set([
      createContract({ id: 1, status: 'ACTIVO' }),
      createContract({ id: 2, status: 'PENDIENTE' }),
      createContract({ id: 3, status: 'FINALIZADO' }),
      createContract({ id: 4, status: 'CANCELADO' })
    ]);

    expect(component.contractStatusSummary()).toEqual([
      { name: 'Activos', count: 1, color: 'active' },
      { name: 'Pendientes', count: 1, color: 'pending' },
      { name: 'Finalizados', count: 1, color: 'completed' },
      { name: 'Cancelados', count: 1, color: 'cancelled' }
    ]);
  });

  it('should generate zero contract summary without records', () => {

    expect(component.contractStatusSummary())
      .toHaveLength(4);

    expect(component.contractStatusSummary().every(
      item => item.count === 0
    )).toBe(true);
  });

  it('should return null without contracts', () => {

    expect(component.sortedContracts()).toEqual([]);
    expect(component.latestContract()).toBeNull();
  });

  it('should return the only available contract', () => {

    component.contracts.set([contract]);

    expect(component.latestContract()).toEqual(contract);
  });

  it('should sort contracts by creation date', () => {

    component.contracts.set([
      createContract({
        id: 1,
        createdAt: '2026-12-01T10:00:00'
      }),
      createContract({
        id: 2,
        createdAt: '2026-12-14T10:00:00'
      }),
      createContract({
        id: 3,
        createdAt: '2026-12-10T10:00:00'
      })
    ]);

    expect(component.sortedContracts().map(item => item.id))
      .toEqual([2, 3, 1]);

    expect(component.latestContract()?.id).toBe(2);
  });

  it('should use contract identifier to resolve equal dates', () => {

    component.contracts.set([
      createContract({ id: 1 }),
      createContract({ id: 5 }),
      createContract({ id: 3 })
    ]);

    expect(component.sortedContracts().map(item => item.id))
      .toEqual([5, 3, 1]);

    expect(component.latestContract()?.id).toBe(5);
  });

  it('should not mutate original contracts order', () => {

    component.contracts.set([
      createContract({ id: 1 }),
      createContract({ id: 2 })
    ]);

    expect(component.sortedContracts().map(item => item.id))
      .toEqual([2, 1]);

    expect(component.contracts().map(item => item.id))
      .toEqual([1, 2]);
  });

  // ==========================================
  // 11. INDICADORES DEL DASHBOARD
  // ==========================================

  it('should configure three dashboard metrics', () => {

    expect(component.metrics()).toHaveLength(3);

    expect(component.metrics().map(item => item.title))
      .toEqual([
        'Ofertas disponibles',
        'Mis postulaciones',
        'Contratos activos'
      ]);
  });

  it('should configure correct metric routes', () => {

    expect(component.metrics().map(item => item.route))
      .toEqual([
        '/worker/job-search',
        '/worker/applications',
        '/worker/contracts'
      ]);
  });

  it('should configure metric icons and colors', () => {

    expect(component.metrics().map(item => item.icon))
      .toEqual(['jobOffers', 'applications', 'contracts']);

    expect(component.metrics().map(item => item.color))
      .toEqual(['blue', 'purple', 'green']);
  });

  it('should display loading metrics initially', () => {

    expect(component.metrics().map(item => item.value))
      .toEqual(['—', '—', '—']);

    expect(component.metrics().map(item => item.description))
      .toEqual([
        'Cargando ofertas...',
        'Cargando solicitudes...',
        'Cargando contratos...'
      ]);
  });

  it('should display zero metrics after loading empty data', () => {

    finishLoading();

    expect(component.metrics().map(item => item.value))
      .toEqual(['0', '0', '0']);
  });

  it('should display loaded metric values', () => {

    finishLoading();

    component.jobOffers.set([
      createOffer({ id: 1 }),
      createOffer({ id: 2 })
    ]);

    component.applications.set([
      createApplication({ id: 1, status: 'PENDIENTE' }),
      createApplication({ id: 2, status: 'ACEPTADA' }),
      createApplication({ id: 3, status: 'RECHAZADA' })
    ]);

    component.contracts.set([
      createContract({ id: 1, status: 'ACTIVO' }),
      createContract({ id: 2, status: 'PENDIENTE' })
    ]);

    expect(component.metrics().map(item => item.value))
      .toEqual(['2', '3', '1']);

    expect(component.metrics().map(item => item.description))
      .toEqual([
        'Ofertas laborales activas',
        '1 pendientes de respuesta',
        '1 pendientes de aceptación'
      ]);
  });

  it.each([
    ['error', 0],
    ['applicationsError', 1],
    ['contractsError', 2]
  ] as const)(
    'should display unavailable information for %s',
    (errorSignal, index) => {

      finishLoading();

      component[errorSignal].set('Error de prueba');

      expect(component.metrics()[index].value).toBe('—');

      expect(component.metrics()[index].description)
        .toBe('Información no disponible');
    }
  );

  it('should request profile completion in applications metric', () => {

    finishLoading();

    component.profileRequiredForApplications.set(true);

    expect(component.metrics()[1].value).toBe('—');

    expect(component.metrics()[1].description)
      .toBe('Completa tu perfil');
  });

  it('should prioritize loading over previous errors', () => {

    component.error.set('Error anterior');
    component.applicationsError.set('Error anterior');
    component.contractsError.set('Error anterior');

    expect(component.metrics().map(item => item.description))
      .toEqual([
        'Cargando ofertas...',
        'Cargando solicitudes...',
        'Cargando contratos...'
      ]);
  });

  it('should prioritize application errors over profile requirement', () => {

    finishLoading();

    component.applicationsError.set('Error de prueba');
    component.profileRequiredForApplications.set(true);

    expect(component.metrics()[1].description)
      .toBe('Información no disponible');
  });

  // ==========================================
  // 12. VALIDACION DE CAMPOS
  // ==========================================

  it.each([
    ['Java', true],
    [' Abancay ', true],
    ['0', true],
    ['TIEMPO_COMPLETO', true],
    ['', false],
    ['   ', false],
    ['\n', false],
    ['\t', false],
    [null, false],
    [undefined, false]
  ] as const)(
    'should validate field value %s',
    (value, expected) => {

      expect(component.isFieldCompleted(value))
        .toBe(expected);
    }
  );

  // ==========================================
  // 13. CALCULO DE PORCENTAJES
  // ==========================================

  it.each([
    [0, 0, 0],
    [1, 0, 0],
    [5, -1, 0],
    [0, 10, 0],
    [1, 4, 25],
    [2, 4, 50],
    [3, 4, 75],
    [4, 4, 100],
    [5, 4, 100],
    [-1, 4, 0],
    [1, 2, 50],
    [1, 10, 10]
  ])(
    'should calculate percentage for %i of %i',
    (value, total, expected) => {

      expect(component.calculatePercentage(value, total))
        .toBeCloseTo(expected);
    }
  );

  it('should preserve fractional percentages', () => {

    expect(component.calculatePercentage(1, 3))
      .toBeCloseTo(33.333333);
  });

  it.each([
    [-100, 0],
    [-1, 0],
    [0, 0],
    [25, 25],
    [50, 50],
    [99.9, 99.9],
    [100, 100],
    [101, 100],
    [1000, 100],
    [NaN, 0],
    [Infinity, 0],
    [-Infinity, 0]
  ])(
    'should clamp percentage %s',
    (value, expected) => {

      expect(component.clampPercentage(value))
        .toBe(expected);
    }
  );

  it.each([
    0,
    10,
    25,
    33.3333,
    50.55,
    99.99,
    100
  ])(
    'should format percentage %s',
    value => {

      const expected = new Intl.NumberFormat('es-PE', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 1
      }).format(value) + '%';

      expect(component.formatPercentage(value))
        .toBe(expected);
    }
  );

  // ==========================================
  // 14. FORMATO DE REMUNERACIONES
  // ==========================================

  it.each([null, undefined])(
    'should display negotiable salary for %s',
    salary => {

      expect(component.formatSalary(salary))
        .toBe('A convenir');
    }
  );

  it.each([
    0,
    100,
    1500,
    1500.5,
    2500.75,
    100000,
    0.01
  ])(
    'should format salary %s in Peruvian currency',
    salary => {

      const expected = new Intl.NumberFormat('es-PE', {
        style: 'currency',
        currency: 'PEN',
        minimumFractionDigits: 2
      }).format(salary);

      expect(component.formatSalary(salary))
        .toBe(expected);
    }
  );

  // ==========================================
  // 15. TIPO DE EMPLEO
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

  // ==========================================
  // 16. FORMATO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-14T10:00:00',
    '2027-01-01T12:00:00',
    '2024-02-29T10:00:00'
  ])(
    'should format application date %s',
    date => {

      const expected = new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(date));

      expect(component.formatDate(date))
        .toBe(expected);
    }
  );

  it.each([
    '',
    'fecha-invalida',
    'invalid-date',
    '2026-99-99'
  ])(
    'should handle invalid application date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('Fecha no disponible');
    }
  );

  it.each([null, ''])(
    'should display undetermined contract date for %s',
    date => {

      expect(component.formatContractDate(date))
        .toBe('Indeterminada');
    }
  );

  it.each([
    '2026-12-15',
    '2027-06-15',
    '2024-02-29',
    '2027-01-01'
  ])(
    'should format contract date %s',
    date => {

      const expected = new Intl.DateTimeFormat('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).format(new Date(`${date}T00:00:00`));

      expect(component.formatContractDate(date))
        .toBe(expected);
    }
  );

  it.each([
    'fecha-invalida',
    '2026-99-99',
    'invalid-date'
  ])(
    'should handle invalid contract date %s',
    date => {

      expect(component.formatContractDate(date))
        .toBe('Fecha no disponible');
    }
  );

  // ==========================================
  // 17. FORMATO DE ESTADOS
  // ==========================================

  it.each([
    ['PENDIENTE', 'Pendiente'],
    ['ACEPTADA', 'Aceptada'],
    ['RECHAZADA', 'Rechazada'],
    ['CANCELADA', 'Cancelada'],
    ['ACTIVO', 'Activo'],
    ['FINALIZADO', 'Finalizado'],
    ['CANCELADO', 'Cancelado'],
    ['ACTIVA', 'Activa'],
    ['pendiente', 'Pendiente'],
    ['aCtIvO', 'Activo'],
    ['', '']
  ])(
    'should format status %s',
    (status, expected) => {

      expect(component.formatStatus(status))
        .toBe(expected);
    }
  );

  // ==========================================
  // 18. IDENTIFICADORES DE CONTRATOS
  // ==========================================

  it.each([
    [0, '000'],
    [1, '001'],
    [9, '009'],
    [10, '010'],
    [99, '099'],
    [100, '100'],
    [999, '999'],
    [1000, '1000']
  ] as const)(
    'should format contract identifier %i',
    (id, expected) => {

      expect(component.formatContractId(id))
        .toBe(expected);
    }
  );

  // ==========================================
  // 19. INICIALES DE EMPRESAS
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
    ['', 'J'],
    ['   ', 'J'],
    ['\t\n', 'J']
  ])(
    'should calculate company initials for %s',
    (name, expected) => {

      expect(component.getCompanyInitials(name))
        .toBe(expected);
    }
  );

  // ==========================================
  // 20. RENDERIZADO DEL DASHBOARD
  // ==========================================

  it('should render the dashboard main sections', () => {

    fixture.detectChanges();

    expect(query('.applications-panel')).not.toBeNull();
    expect(query('.employment-panel')).not.toBeNull();
    expect(query('.recent-jobs')).not.toBeNull();
    expect(query('.profile-card')).not.toBeNull();
    expect(query('.quick-access')).not.toBeNull();
  });

  it('should render three dashboard metric values', () => {

    fixture.detectChanges();

    expect(count('.stat-value')).toBe(3);
  });

  it('should render four quick access links', () => {

    fixture.detectChanges();

    expect(count('.quick-grid .quick-item')).toBe(4);
  });

  it('should render correct quick access routes', () => {

    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.quick-grid .quick-item'
      )
    ) as HTMLAnchorElement[];

    expect(links.map(link => link.getAttribute('href')))
      .toEqual([
        '/worker/job-search',
        '/worker/applications',
        '/worker/contracts',
        '/worker/job-search'
      ]);
  });

  it('should render available job offers', () => {

    fixture.detectChanges();

    expect(count('.recent-jobs .job-card')).toBe(1);

    expect(text('.recent-jobs .job-information h3'))
      .toBe(jobOffer.title);

    expect(text('.recent-jobs .company-name'))
      .toBe(jobOffer.companyName);
  });

  it('should render the formal employment badge', () => {

    fixture.detectChanges();

    expect(text('.employment-type-badge')).toBe('Formal');

    expect(query('.employment-type-badge')
      ?.classList.contains('formal')).toBe(true);
  });

  it('should render the informal employment badge', () => {

    jobOfferServiceMock.getJobOffers.mockReturnValue(
      of([
        createOffer({
          employmentType: 'INFORMAL'
        })
      ])
    );

    fixture.detectChanges();

    expect(text('.employment-type-badge')).toBe('Informal');

    expect(query('.employment-type-badge')
      ?.classList.contains('informal')).toBe(true);
  });

  it('should render unclassified employment type', () => {

    jobOfferServiceMock.getJobOffers.mockReturnValue(
      of([
        createOffer({ employmentType: null })
      ])
    );

    fixture.detectChanges();

    expect(text('.employment-type-badge'))
      .toBe('Pendiente de clasificación');
  });

  it('should render negotiable salary without salary type', () => {

    jobOfferServiceMock.getJobOffers.mockReturnValue(
      of([
        createOffer({
          salary: null,
          salaryType: null
        })
      ])
    );

    fixture.detectChanges();

    expect(text('.job-salary')).toBe('A convenir');
    expect(query('.job-salary small')).toBeNull();
  });

  it('should render the correct job details route', () => {

    fixture.detectChanges();

    expect(query('.job-detail-button')
      ?.getAttribute('href')).toBe('/job-offers/1');
  });

  it('should render recent applications', () => {

    fixture.detectChanges();

    expect(count('.recent-application-item')).toBe(1);

    expect(text('.recent-application-item h4'))
      .toBe(application.jobTitle);

    expect(text('.application-badge'))
      .toBe('Pendiente');
  });

  it('should render four application progress indicators', () => {

    fixture.detectChanges();

    expect(count('.application-progress')).toBe(4);

    expect(query(
      '.application-progress[aria-label="Pendientes"]'
    )?.getAttribute('aria-valuenow')).toBe('100');
  });

  it('should render the most recent contract', () => {

    fixture.detectChanges();

    expect(query('.employment-contract')).not.toBeNull();

    expect(text('.employment-company h4'))
      .toBe(contract.jobTitle);

    expect(text('.employment-company small'))
      .toContain('001');
  });

  it('should render pending contract acceptance notice', () => {

    fixture.detectChanges();

    expect(text('.employment-notice')).toContain(
      'Tienes un contrato pendiente de aceptación.'
    );

    expect(text('.employment-button'))
      .toContain('Revisar contrato');
  });

  it('should hide acceptance notice for an active contract', () => {

    contractServiceMock.getMyWorkerContracts.mockReturnValue(
      of([
        createContract({ status: 'ACTIVO' })
      ])
    );

    fixture.detectChanges();

    expect(query('.employment-notice')).toBeNull();

    expect(text('.employment-button'))
      .toContain('Ver mis contratos');
  });

  it('should render the completed professional profile', () => {

    fixture.detectChanges();

    expect(text('.profile-progress-inner strong'))
      .toBe('100%');

    expect(count('.profile-check-item.completed'))
      .toBe(6);

    expect(text('.profile-card .profile-button'))
      .toContain('Actualizar mi perfil');
  });

  it('should render an incomplete professional profile', () => {

    workerProfileServiceMock.getMyProfile.mockReturnValue(
      of(
        createProfile({
          skills: null,
          experience: null
        })
      )
    );

    fixture.detectChanges();

    expect(text('.profile-progress-inner strong'))
      .toBe('67%');

    expect(count('.profile-check-item.completed'))
      .toBe(4);

    expect(text('.profile-card .profile-button'))
      .toContain('Completar mi perfil');
  });

  // ==========================================
  // 21. ESTADOS VACIOS
  // ==========================================

  it('should render empty job offers state', () => {

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.recent-jobs .empty-state h3'))
      .toBe('No hay ofertas disponibles');
  });

  it('should render empty applications state', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.applications-panel .compact-empty-state'))
      .toContain('Todavía no has realizado postulaciones.');
  });

  it('should render empty contracts state', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.employment-panel .compact-empty-state'))
      .toContain('Todavía no tienes contratos laborales registrados.');
  });

  it('should render profile registration requirement', () => {

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(httpError(404));

    applicationServiceMock.getMyApplications
      .mockReturnValue(httpError(404));

    fixture.detectChanges();

    expect(text('.profile-card .profile-button'))
      .toContain('Crear mi perfil');

    expect(text('.applications-panel .empty-state h3'))
      .toBe('Necesitas un perfil profesional');

    expect(text('.profile-progress-inner strong'))
      .toBe('0%');
  });

  // ==========================================
  // 22. ESTADOS DE CARGA
  // ==========================================

  it('should render loading states for pending requests', () => {

    const offersResponse = new Subject<JobOffer[]>();
    const applicationsResponse = new Subject<Application[]>();
    const profileResponse = new Subject<WorkerProfile>();
    const contractsResponse = new Subject<Contract[]>();

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(offersResponse);

    applicationServiceMock.getMyApplications
      .mockReturnValue(applicationsResponse);

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(profileResponse);

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(contractsResponse);

    fixture.detectChanges();

    expect(query('.recent-jobs .loading-state'))
      .not.toBeNull();

    expect(query('.applications-panel .loading-state'))
      .not.toBeNull();

    expect(query('.employment-panel .loading-state'))
      .not.toBeNull();

    expect(query('.profile-card .compact-loading-state'))
      .not.toBeNull();

    expect(component.refreshing()).toBe(true);

    offersResponse.next([jobOffer]);
    applicationsResponse.next([application]);
    profileResponse.next(workerProfile);
    contractsResponse.next([contract]);

    offersResponse.complete();
    applicationsResponse.complete();
    profileResponse.complete();
    contractsResponse.complete();

    fixture.detectChanges();

    expect(component.refreshing()).toBe(false);

    expect(query('.recent-jobs .loading-state'))
      .toBeNull();

    expect(query('.applications-panel .loading-state'))
      .toBeNull();

    expect(query('.employment-panel .loading-state'))
      .toBeNull();

    expect(query('.profile-card .compact-loading-state'))
      .toBeNull();
  });

  // ==========================================
  // 23. ERRORES Y REINTENTOS DESDE EL HTML
  // ==========================================

  it('should render job offers error and retry successfully', () => {

    jobOfferServiceMock.getJobOffers
      .mockReturnValueOnce(httpError(500));

    fixture.detectChanges();

    expect(text('.recent-jobs .error-state h3'))
      .toBe('No pudimos cargar las ofertas');

    query('.recent-jobs .retry-button')?.click();

    fixture.detectChanges();

    expect(jobOfferServiceMock.getJobOffers)
      .toHaveBeenCalledTimes(2);

    expect(query('.recent-jobs .error-state')).toBeNull();

    expect(count('.recent-jobs .job-card')).toBe(1);
  });

  it('should render applications error and retry successfully', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(httpError(500));

    fixture.detectChanges();

    expect(text('.applications-panel .error-state h3'))
      .toBe('No pudimos cargar tus postulaciones');

    query('.applications-panel .retry-button')?.click();

    fixture.detectChanges();

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(2);

    expect(query('.applications-panel .error-state'))
      .toBeNull();

    expect(count('.recent-application-item')).toBe(1);
  });

  it('should render contracts error and retry successfully', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValueOnce(httpError(500));

    fixture.detectChanges();

    expect(text('.employment-panel .error-state h3'))
      .toBe('No pudimos cargar tus contratos');

    query('.employment-panel .retry-button')?.click();

    fixture.detectChanges();

    expect(contractServiceMock.getMyWorkerContracts)
      .toHaveBeenCalledTimes(2);

    expect(query('.employment-panel .error-state'))
      .toBeNull();

    expect(query('.employment-contract')).not.toBeNull();
  });

  it('should render profile error and retry successfully', () => {

    workerProfileServiceMock.getMyProfile
      .mockReturnValueOnce(httpError(500));

    fixture.detectChanges();

    expect(text('.profile-card .compact-error-state p'))
      .toBe('No se pudo cargar tu perfil profesional.');

    query('.profile-card .retry-button')?.click();

    fixture.detectChanges();

    expect(workerProfileServiceMock.getMyProfile)
      .toHaveBeenCalledTimes(2);

    expect(query('.profile-card .compact-error-state'))
      .toBeNull();

    expect(text('.profile-progress-inner strong'))
      .toBe('100%');
  });

  // ==========================================
  // 24. CICLO DE VIDA Y SUSCRIPCIONES
  // ==========================================

  it('should unsubscribe from requests when dashboard is destroyed', () => {

    const offersResponse = new Subject<JobOffer[]>();
    const applicationsResponse = new Subject<Application[]>();
    const profileResponse = new Subject<WorkerProfile>();
    const contractsResponse = new Subject<Contract[]>();

    jobOfferServiceMock.getJobOffers
      .mockReturnValue(offersResponse);

    applicationServiceMock.getMyApplications
      .mockReturnValue(applicationsResponse);

    workerProfileServiceMock.getMyProfile
      .mockReturnValue(profileResponse);

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(contractsResponse);

    component.refreshDashboard();

    expect(offersResponse.observed).toBe(true);
    expect(applicationsResponse.observed).toBe(true);
    expect(profileResponse.observed).toBe(true);
    expect(contractsResponse.observed).toBe(true);

    fixture.destroy();

    expect(offersResponse.observed).toBe(false);
    expect(applicationsResponse.observed).toBe(false);
    expect(profileResponse.observed).toBe(false);
    expect(contractsResponse.observed).toBe(false);

    offersResponse.next([jobOffer]);
    applicationsResponse.next([application]);
    profileResponse.next(workerProfile);
    contractsResponse.next([contract]);

    expect(component.jobOffers()).toEqual([]);
    expect(component.applications()).toEqual([]);
    expect(component.profile()).toBeNull();
    expect(component.contracts()).toEqual([]);

    offersResponse.complete();
    applicationsResponse.complete();
    profileResponse.complete();
    contractsResponse.complete();
  });

});