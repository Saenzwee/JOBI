import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter
} from '@angular/router';

import {
  BehaviorSubject,
  Subject,
  of,
  throwError
} from 'rxjs';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { JobOfferDetails } from './job-offer-details';

import { JobOffer } from '../../../../core/models/job-offer.model';
import { Application } from '../../../../core/models/application.model';
import { WorkerProfile } from '../../../../core/models/worker-profile.model';

import { AuthService } from '../../../../core/services/auth.service';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { WorkerProfileService } from '../../../../core/services/worker-profile.service';

describe('JobOfferDetails', () => {

  let component: JobOfferDetails;
  let router: Router;

  const authenticated = signal(true);
  const workerRole = signal(true);

  const formalOffer: JobOffer = {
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

  const informalOffer: JobOffer = {
    ...formalOffer,
    id: 2,
    title: 'Servicio de soporte tecnico',
    employmentType: 'INFORMAL'
  };

  const profile: WorkerProfile = {
    id: 3,
    userId: 5,
    occupation: 'Programador',
    description: 'Estudiante de informatica',
    skills: 'Java, Angular, MySQL',
    experience: 'Dos años de experiencia profesional',
    practicalExperience: 'Reparacion de computadoras',
    location: 'Abancay',
    availability: 'Tiempo completo',
    updatedAt: '2026-12-14T10:00:00'
  };

  const application: Application = {
    id: 1,
    workerId: 3,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    occupation: 'Programador',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    employmentType: 'FORMAL',
    skillsSnapshot: 'Java, Angular, MySQL',
    experienceSnapshot: 'Dos años de experiencia',
    availabilitySnapshot: 'Tiempo completo',
    cvAvailable: true,
    cvFileName: 'cv.pdf',
    message: 'Estoy interesado',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T10:00:00'
  };

  const authServiceMock = {
    isAuthenticated: authenticated.asReadonly(),
    hasRole: vi.fn()
  };

  const jobOfferServiceMock = {
    getJobOfferById: vi.fn()
  };

  const profileServiceMock = {
    getMyProfile: vi.fn()
  };

  const applicationServiceMock = {
    getMyApplications: vi.fn(),
    createApplication: vi.fn()
  };

  let params: BehaviorSubject<
    ReturnType<typeof convertToParamMap>
  >;

  function httpError(
    status: number,
    error: unknown = null
  ): HttpErrorResponse {

    return new HttpErrorResponse({
      status,
      error,
      statusText: 'Error de prueba'
    });
  }

  function createPdf(
    name = 'cv.pdf',
    size = 100,
    type = 'application/pdf'
  ): File {

    return new File(
      [new Uint8Array(size)],
      name,
      { type }
    );
  }

  function createFileEvent(file: File | null) {

    const input = document.createElement('input');

    input.type = 'file';

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: file ? [file] : []
    });

    Object.defineProperty(input, 'value', {
      configurable: true,
      writable: true,
      value: file ? file.name : ''
    });

    const event = new Event('change');

    Object.defineProperty(event, 'target', {
      value: input
    });

    return { input, event };
  }

  function prepareApplication(
    offer: JobOffer = formalOffer
  ): void {

    component.jobOffer.set(offer);
    component.loading.set(false);
    component.hasProfile.set(true);
    component.workerProfile.set(profile);
    component.application.set(null);
    component.verificando.set(false);
    component.verificationError.set('');
    component.submitting.set(false);

    component.skillsSummary.set(
      profile.skills ?? ''
    );

    component.experienceSummary.set(
      offer.employmentType === 'INFORMAL'
        ? profile.practicalExperience ?? ''
        : profile.experience ?? ''
    );

    component.availabilitySummary.set(
      profile.availability ?? ''
    );

    component.openModal();

    if (offer.employmentType === 'FORMAL') {
      component.cvFile.set(createPdf());
    }
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    authenticated.set(true);
    workerRole.set(true);

    authServiceMock.hasRole.mockImplementation(
      (role: string) =>
        role === 'TRABAJADOR' && workerRole()
    );

    jobOfferServiceMock.getJobOfferById
      .mockImplementation((id: number) =>
        of(id === 2 ? informalOffer : formalOffer)
      );

    profileServiceMock.getMyProfile
      .mockReturnValue(of(profile));

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([]));

    applicationServiceMock.createApplication
      .mockReturnValue(of(application));

    params = new BehaviorSubject(
      convertToParamMap({ id: '1' })
    );

    await TestBed.configureTestingModule({
      imports: [JobOfferDetails],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: params.asObservable()
          }
        },
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: JobOfferService,
          useValue: jobOfferServiceMock
        },
        {
          provide: WorkerProfileService,
          useValue: profileServiceMock
        },
        {
          provide: ApplicationService,
          useValue: applicationServiceMock
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(
      JobOfferDetails
    );

    component = fixture.componentInstance;

    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);
  });

  // ==========================================
  // 1. INICIALIZACION
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize without an offer', () => {
    expect(component.jobOffer()).toBeNull();
    expect(component.loading()).toBe(true);
  });

  it('should initialize without an application', () => {
    expect(component.application()).toBeNull();
  });

  it('should initialize without a worker profile', () => {
    expect(component.workerProfile()).toBeNull();
    expect(component.hasProfile()).toBe(false);
  });

  it('should initialize without active operations', () => {
    expect(component.verificando()).toBe(false);
    expect(component.submitting()).toBe(false);
    expect(component.modalOpen()).toBe(false);
  });

  it('should initialize without messages', () => {
    expect(component.error()).toBe('');
    expect(component.verificationError()).toBe('');
    expect(component.applicationError()).toBe('');
    expect(component.applicationSuccess()).toBe('');
  });

  it('should initialize empty application fields', () => {
    expect(component.message()).toBe('');
    expect(component.skillsSummary()).toBe('');
    expect(component.experienceSummary()).toBe('');
    expect(component.availabilitySummary()).toBe('');
    expect(component.cvFile()).toBeNull();
  });

  it('should initialize with 2000 remaining characters', () => {
    expect(component.remainingCharacters()).toBe(2000);
  });

  // ==========================================
  // 2. AUTENTICACION Y ROLES
  // ==========================================

  it('should expose authentication state', () => {
    expect(component.isAuthenticated()).toBe(true);

    authenticated.set(false);

    expect(component.isAuthenticated()).toBe(false);
  });

  it('should identify the worker role', () => {
    expect(component.esTrabajador()).toBe(true);

    expect(authServiceMock.hasRole)
      .toHaveBeenCalledWith('TRABAJADOR');
  });

  it('should reject non-worker roles', () => {
    workerRole.set(false);

    expect(component.esTrabajador()).toBe(false);
  });

  // ==========================================
  // 3. CARGA DE OFERTAS
  // ==========================================

  it('should load an offer from the route identifier', () => {

    component.ngOnInit();

    expect(jobOfferServiceMock.getJobOfferById)
      .toHaveBeenCalledWith(1);

    expect(component.jobOffer()).toEqual(formalOffer);
    expect(component.loading()).toBe(false);
  });

  it('should verify application history after loading', () => {

    component.ngOnInit();

    expect(profileServiceMock.getMyProfile)
      .toHaveBeenCalledTimes(1);

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(1);
  });

  it.each([
    '0',
    '-1',
    'abc',
    '1.5',
    '',
    'NaN',
    'Infinity'
  ])(
    'should reject invalid offer identifier %j',
    id => {

      params.next(convertToParamMap({ id }));

      component.ngOnInit();

      expect(component.jobOffer()).toBeNull();
      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'El identificador de la oferta no es válido.'
      );

      expect(jobOfferServiceMock.getJobOfferById)
        .not.toHaveBeenCalled();
    }
  );

  it('should reject a missing offer identifier', () => {

    params.next(convertToParamMap({}));

    component.ngOnInit();

    expect(component.error()).toBe(
      'El identificador de la oferta no es válido.'
    );

    expect(component.loading()).toBe(false);

    expect(jobOfferServiceMock.getJobOfferById)
      .not.toHaveBeenCalled();
  });

  it.each([0, 400, 401, 403, 404, 500])(
    'should handle offer loading HTTP error %i',
    status => {

      jobOfferServiceMock.getJobOfferById
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.ngOnInit();

      expect(component.jobOffer()).toBeNull();
      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudo cargar la oferta laboral.'
      );

      expect(profileServiceMock.getMyProfile)
        .not.toHaveBeenCalled();
    }
  );

  it('should handle generic offer loading errors', () => {

    jobOfferServiceMock.getJobOfferById
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.ngOnInit();

    expect(component.error()).toBe(
      'No se pudo cargar la oferta laboral.'
    );

    expect(component.loading()).toBe(false);
  });

  it('should track offer loading progress', () => {

    const response = new Subject<JobOffer>();

    jobOfferServiceMock.getJobOfferById
      .mockReturnValue(response.asObservable());

    component.ngOnInit();

    expect(component.loading()).toBe(true);

    response.next(formalOffer);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.jobOffer()).toEqual(formalOffer);
  });

  it('should load a different offer after route changes', () => {

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    expect(jobOfferServiceMock.getJobOfferById)
      .toHaveBeenCalledWith(2);

    expect(component.jobOffer()).toEqual(informalOffer);
  });

  it('should recover after an invalid route identifier', () => {

    params.next(convertToParamMap({ id: 'abc' }));

    component.ngOnInit();

    expect(component.error()).not.toBe('');

    params.next(convertToParamMap({ id: '1' }));

    expect(component.error()).toBe('');
    expect(component.jobOffer()).toEqual(formalOffer);
  });

  it('should recover after an offer loading failure', () => {

    jobOfferServiceMock.getJobOfferById
      .mockReturnValueOnce(
        throwError(() => httpError(500))
      );

    component.ngOnInit();

    expect(component.error()).not.toBe('');

    params.next(convertToParamMap({ id: '2' }));

    expect(component.error()).toBe('');
    expect(component.jobOffer()).toEqual(informalOffer);
  });

  it('should reset previous offer state during navigation', () => {

    component.ngOnInit();

    component.application.set(application);
    component.error.set('Error anterior');
    component.verificationError.set('Error anterior');
    component.applicationError.set('Error anterior');
    component.applicationSuccess.set('Mensaje anterior');
    component.modalOpen.set(true);
    component.message.set('Mensaje anterior');
    component.hasProfile.set(true);
    component.verificando.set(true);
    component.submitting.set(true);
    component.cvFile.set(createPdf());

    const response = new Subject<JobOffer>();

    jobOfferServiceMock.getJobOfferById
      .mockReturnValue(response.asObservable());

    params.next(convertToParamMap({ id: '2' }));

    expect(component.jobOffer()).toBeNull();
    expect(component.application()).toBeNull();
    expect(component.workerProfile()).toBeNull();

    expect(component.error()).toBe('');
    expect(component.verificationError()).toBe('');
    expect(component.applicationError()).toBe('');
    expect(component.applicationSuccess()).toBe('');

    expect(component.modalOpen()).toBe(false);
    expect(component.message()).toBe('');
    expect(component.hasProfile()).toBe(false);
    expect(component.verificando()).toBe(false);
    expect(component.submitting()).toBe(false);

    expect(component.skillsSummary()).toBe('');
    expect(component.experienceSummary()).toBe('');
    expect(component.availabilitySummary()).toBe('');
    expect(component.cvFile()).toBeNull();
    expect(component.loading()).toBe(true);

    response.next(informalOffer);
    response.complete();
  });

  it('should ignore an outdated offer loading response', () => {

    const firstResponse = new Subject<JobOffer>();

    jobOfferServiceMock.getJobOfferById
      .mockReturnValueOnce(
        firstResponse.asObservable()
      );

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    firstResponse.next(formalOffer);
    firstResponse.complete();

    expect(component.jobOffer()).toEqual(informalOffer);
  });

  // ==========================================
  // 4. VERIFICACION DEL PERFIL
  // ==========================================

  it('should not verify without an offer', () => {

    component.checkApplicationStatus();

    expect(profileServiceMock.getMyProfile)
      .not.toHaveBeenCalled();
  });

  it('should prevent simultaneous profile verification', () => {

    component.jobOffer.set(formalOffer);
    component.verificando.set(true);

    component.checkApplicationStatus();

    expect(profileServiceMock.getMyProfile)
      .not.toHaveBeenCalled();
  });

  it('should not verify an unauthenticated user', () => {

    authenticated.set(false);

    component.ngOnInit();

    expect(profileServiceMock.getMyProfile)
      .not.toHaveBeenCalled();

    expect(component.hasProfile()).toBe(false);
  });

  it('should not verify a non-worker user', () => {

    workerRole.set(false);

    component.ngOnInit();

    expect(profileServiceMock.getMyProfile)
      .not.toHaveBeenCalled();
  });

  it('should load the professional profile', () => {

    component.ngOnInit();

    expect(component.hasProfile()).toBe(true);
    expect(component.workerProfile()).toEqual(profile);
    expect(component.verificando()).toBe(false);
  });

  it('should populate the skills summary', () => {

    component.ngOnInit();

    expect(component.skillsSummary())
      .toBe(profile.skills);
  });

  it('should use professional experience for formal employment', () => {

    component.ngOnInit();

    expect(component.experienceSummary())
      .toBe(profile.experience);
  });

  it('should use practical experience for informal employment', () => {

    params.next(convertToParamMap({ id: '2' }));

    component.ngOnInit();

    expect(component.experienceSummary())
      .toBe(profile.practicalExperience);
  });

  it('should populate the availability summary', () => {

    component.ngOnInit();

    expect(component.availabilitySummary())
      .toBe(profile.availability);
  });

  it('should replace nullable profile fields with empty strings', () => {

    profileServiceMock.getMyProfile
      .mockReturnValue(of({
        ...profile,
        skills: null,
        experience: null,
        availability: null
      }));

    component.ngOnInit();

    expect(component.skillsSummary()).toBe('');
    expect(component.experienceSummary()).toBe('');
    expect(component.availabilitySummary()).toBe('');
  });

  it('should handle missing practical experience', () => {

    params.next(convertToParamMap({ id: '2' }));

    profileServiceMock.getMyProfile
      .mockReturnValue(of({
        ...profile,
        practicalExperience: null
      }));

    component.ngOnInit();

    expect(component.experienceSummary()).toBe('');
  });

  it('should handle a missing worker profile', () => {

    profileServiceMock.getMyProfile
      .mockReturnValue(
        throwError(() => httpError(404))
      );

    component.ngOnInit();

    expect(component.hasProfile()).toBe(false);
    expect(component.verificando()).toBe(false);
    expect(component.verificationError()).toBe('');

    expect(applicationServiceMock.getMyApplications)
      .not.toHaveBeenCalled();
  });

  it.each([0, 400, 401, 403, 409, 500])(
    'should handle profile verification HTTP error %i',
    status => {

      profileServiceMock.getMyProfile
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.ngOnInit();

      expect(component.hasProfile()).toBe(false);
      expect(component.verificando()).toBe(false);

      expect(component.verificationError()).toBe(
        'No se pudo verificar tu historial de postulaciones.'
      );
    }
  );

  it('should track profile verification progress', () => {

    const response = new Subject<WorkerProfile>();

    profileServiceMock.getMyProfile
      .mockReturnValue(response.asObservable());

    component.ngOnInit();

    expect(component.verificando()).toBe(true);
    expect(component.canApply()).toBe(false);

    response.next(profile);
    response.complete();

    expect(component.verificando()).toBe(false);
    expect(component.hasProfile()).toBe(true);
  });

  it('should clear previous verification errors', () => {

    component.jobOffer.set(formalOffer);
    component.verificationError.set('Error anterior');

    component.checkApplicationStatus();

    expect(component.verificationError()).toBe('');
  });

  // ==========================================
  // 5. HISTORIAL DE POSTULACIONES
  // ==========================================

  it('should allow an offer without previous applications', () => {

    component.ngOnInit();

    expect(component.application()).toBeNull();
    expect(component.canApply()).toBe(true);
  });

  it('should identify an existing application', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([application]));

    component.ngOnInit();

    expect(component.application()).toEqual(application);
    expect(component.canApply()).toBe(false);
  });

  it('should ignore applications for other offers', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([
        {
          ...application,
          jobOfferId: 99
        }
      ]));

    component.ngOnInit();

    expect(component.application()).toBeNull();
    expect(component.canApply()).toBe(true);
  });

  it('should find the matching application among multiple records', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([
        {
          ...application,
          id: 2,
          jobOfferId: 99
        },
        application
      ]));

    component.ngOnInit();

    expect(component.application()).toEqual(application);
  });

  it.each([
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ] as const)(
    'should prevent duplicate applications with status %s',
    status => {

      applicationServiceMock.getMyApplications
        .mockReturnValue(of([
          {
            ...application,
            status
          }
        ]));

      component.ngOnInit();

      expect(component.canApply()).toBe(false);
    }
  );

  it.each([0, 400, 401, 403, 404, 409, 500])(
    'should handle application history HTTP error %i',
    status => {

      applicationServiceMock.getMyApplications
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.ngOnInit();

      expect(component.hasProfile()).toBe(true);
      expect(component.verificando()).toBe(false);
      expect(component.canApply()).toBe(false);

      expect(component.verificationError()).toBe(
        'No se pudo verificar tu historial de postulaciones.'
      );
    }
  );

  it('should handle generic verification errors', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.ngOnInit();

    expect(component.verificando()).toBe(false);

    expect(component.verificationError()).toBe(
      'No se pudo verificar tu historial de postulaciones.'
    );
  });

  it('should track application history loading', () => {

    const response = new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValue(response.asObservable());

    component.ngOnInit();

    expect(component.hasProfile()).toBe(true);
    expect(component.verificando()).toBe(true);
    expect(component.canApply()).toBe(false);

    response.next([]);
    response.complete();

    expect(component.verificando()).toBe(false);
    expect(component.canApply()).toBe(true);
  });

  it('should recover after failed history verification', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(
        throwError(() => httpError(500))
      );

    component.ngOnInit();

    expect(component.canApply()).toBe(false);

    component.checkApplicationStatus();

    expect(component.verificationError()).toBe('');
    expect(component.canApply()).toBe(true);
  });

  // ==========================================
  // 6. RESPUESTAS OBSOLETAS
  // ==========================================

  it('should ignore a profile response from a previous offer', () => {

    const response = new Subject<WorkerProfile>();

    profileServiceMock.getMyProfile
      .mockReturnValueOnce(response.asObservable());

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    response.next({
      ...profile,
      skills: 'Informacion obsoleta'
    });

    response.complete();

    expect(component.jobOffer()).toEqual(informalOffer);

    expect(component.skillsSummary())
      .toBe(profile.skills);

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(1);
  });

  it('should ignore previous profile verification errors', () => {

    const response = new Subject<WorkerProfile>();

    profileServiceMock.getMyProfile
      .mockReturnValueOnce(response.asObservable());

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    response.error(httpError(500));

    expect(component.verificationError()).toBe('');
    expect(component.hasProfile()).toBe(true);
  });

  it('should ignore outdated application history', () => {

    const response = new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(response.asObservable());

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    response.next([application]);
    response.complete();

    expect(component.jobOffer()).toEqual(informalOffer);
    expect(component.application()).toBeNull();
  });

  it('should ignore outdated application history errors', () => {

    const response = new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(response.asObservable());

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    response.error(httpError(500));

    expect(component.verificationError()).toBe('');
    expect(component.canApply()).toBe(true);
  });

  it('should preserve the current verification state', () => {

    const previousResponse =
      new Subject<Application[]>();

    const currentResponse =
      new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValueOnce(
        previousResponse.asObservable()
      )
      .mockReturnValueOnce(
        currentResponse.asObservable()
      );

    component.ngOnInit();

    params.next(convertToParamMap({ id: '2' }));

    previousResponse.next([]);
    previousResponse.complete();

    expect(component.verificando()).toBe(true);

    currentResponse.next([]);
    currentResponse.complete();

    expect(component.verificando()).toBe(false);
  });

  // ==========================================
  // 7. VALIDACIONES PARA POSTULAR
  // ==========================================

  it('should allow applying to an active formal offer', () => {

    prepareApplication();

    expect(component.canApply()).toBe(true);
  });

  it('should allow applying to an active informal offer', () => {

    prepareApplication(informalOffer);

    expect(component.canApply()).toBe(true);
  });

  it('should prevent applying without an offer', () => {

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying to an unclassified offer', () => {

    prepareApplication();

    component.jobOffer.set({
      ...formalOffer,
      employmentType: null
    });

    expect(component.canApply()).toBe(false);
  });

  it.each(['PAUSADA', 'CERRADA'])(
    'should prevent applying to a %s offer',
    status => {

      prepareApplication();

      component.jobOffer.set({
        ...formalOffer,
        status
      });

      expect(component.canApply()).toBe(false);
    }
  );

  it('should prevent applying without authentication', () => {

    prepareApplication();

    authenticated.set(false);

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying without the worker role', () => {

    prepareApplication();

    workerRole.set(false);

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying without a profile', () => {

    prepareApplication();

    component.hasProfile.set(false);

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying with an existing application', () => {

    prepareApplication();

    component.application.set(application);

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying during verification', () => {

    prepareApplication();

    component.verificando.set(true);

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying after verification failure', () => {

    prepareApplication();

    component.verificationError.set('Error');

    expect(component.canApply()).toBe(false);
  });

  it('should prevent applying while submitting', () => {

    prepareApplication();

    component.submitting.set(true);

    expect(component.canApply()).toBe(false);
  });

  // ==========================================
  // 8. INICIO DE SESION Y MODAL
  // ==========================================

  it('should redirect to login with the current return URL', () => {

    component.signIn();

    expect(router.navigate).toHaveBeenCalledWith(
      ['/login'],
      {
        queryParams: {
          returnUrl: router.url
        }
      }
    );
  });

  it('should redirect unauthenticated users when opening the modal', () => {

    authenticated.set(false);

    component.openModal();

    expect(router.navigate).toHaveBeenCalled();

    expect(component.modalOpen()).toBe(false);
  });

  it('should prevent opening the modal when applying is not allowed', () => {

    component.openModal();

    expect(component.modalOpen()).toBe(false);
  });

  it('should open the application modal', () => {

    prepareApplication();

    expect(component.modalOpen()).toBe(true);
  });

  it('should reset previous application information when opening the modal', () => {

    prepareApplication();

    component.applicationError.set('Error anterior');
    component.applicationSuccess.set('Mensaje anterior');
    component.message.set('Mensaje anterior');
    component.cvFile.set(createPdf());

    component.openModal();

    expect(component.applicationError()).toBe('');
    expect(component.applicationSuccess()).toBe('');
    expect(component.message()).toBe('');
    expect(component.cvFile()).toBeNull();
  });

  it('should close the application modal', () => {

    prepareApplication();

    component.closeModal();

    expect(component.modalOpen()).toBe(false);
  });

  it('should clear form data when closing the modal', () => {

    prepareApplication();

    component.message.set('Mensaje de prueba');
    component.applicationError.set('Error');

    component.closeModal();

    expect(component.message()).toBe('');
    expect(component.applicationError()).toBe('');
    expect(component.cvFile()).toBeNull();
  });

  it('should prevent closing the modal while submitting', () => {

    prepareApplication();

    component.submitting.set(true);

    component.closeModal();

    expect(component.modalOpen()).toBe(true);
  });

  // ==========================================
  // 9. LIMITE DEL MENSAJE
  // ==========================================

  it.each([
    [0, 2000],
    [1, 1999],
    [100, 1900],
    [1999, 1],
    [2000, 0],
    [2001, -1]
  ])(
    'should calculate remaining characters for length %i',
    (length, remaining) => {

      component.message.set('a'.repeat(length));

      expect(component.remainingCharacters())
        .toBe(remaining);
    }
  );

  // ==========================================
  // 10. SELECCION DEL CV
  // ==========================================

  it('should clear the CV when no file is selected', () => {

    component.cvFile.set(createPdf());

    const { event } = createFileEvent(null);

    component.onCvSelected(event);

    expect(component.cvFile()).toBeNull();
  });

  it('should handle a null file list', () => {

    const { input, event } = createFileEvent(null);

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: null
    });

    component.onCvSelected(event);

    expect(component.cvFile()).toBeNull();
  });

  it('should clear previous CV validation errors', () => {

    component.applicationError.set('Error anterior');

    const { event } = createFileEvent(createPdf());

    component.onCvSelected(event);

    expect(component.applicationError()).toBe('');
  });

  it('should store a valid PDF file', () => {

    const file = createPdf();

    const { event } = createFileEvent(file);

    component.onCvSelected(event);

    expect(component.cvFile()).toBe(file);
  });

  const maxSize = 5 * 1024 * 1024;

  it('should reject a CV larger than 5 MiB', () => {

    const file = createPdf(
      'cv.pdf',
      maxSize + 1
    );

    const { input, event } = createFileEvent(file);

    component.onCvSelected(event);

    expect(component.cvFile()).toBeNull();
    expect(input.value).toBe('');

    expect(component.applicationError()).toBe(
      'El CV no puede superar los 5 MiB.'
    );
  });

  it.each([100, 1024, maxSize - 1, maxSize])(
    'should accept a PDF of %i bytes',
    size => {

      const file = createPdf('cv.pdf', size);

      const { event } = createFileEvent(file);

      component.onCvSelected(event);

      expect(component.cvFile()).toBe(file);
      expect(component.applicationError()).toBe('');
    }
  );

  it.each([
    ['cv.docx', 'application/pdf'],
    ['cv.exe', 'application/pdf'],
    ['cv.txt', 'text/plain'],
    ['cv.pdf.exe', 'application/pdf'],
    ['cv', 'application/pdf'],
    ['cv.pdf', 'image/png'],
    ['cv.pdf', 'text/plain'],
    ['cv.pdf', 'application/octet-stream']
  ])(
    'should reject invalid CV %s with MIME %s',
    (name, type) => {

      const file = createPdf(name, 100, type);

      const { input, event } = createFileEvent(file);

      component.onCvSelected(event);

      expect(component.cvFile()).toBeNull();
      expect(input.value).toBe('');

      expect(component.applicationError()).toBe(
        'Adjunta un archivo PDF válido.'
      );
    }
  );

  it.each([
    ['cv.pdf', 'application/pdf'],
    ['CV.PDF', 'application/pdf'],
    ['cv.PdF', 'application/pdf'],
    ['mi curriculum.pdf', 'application/pdf'],
    ['cv.pdf', '']
  ])(
    'should accept PDF %s with MIME %s',
    (name, type) => {

      const file = createPdf(name, 100, type);

      const { event } = createFileEvent(file);

      component.onCvSelected(event);

      expect(component.cvFile()).toBe(file);
    }
  );

  it('should remove a previous valid CV after selecting an invalid file', () => {

    component.cvFile.set(createPdf());

    const { event } = createFileEvent(
      createPdf('archivo.txt', 100, 'text/plain')
    );

    component.onCvSelected(event);

    expect(component.cvFile()).toBeNull();
  });

  // ==========================================
  // 11. VALIDACIONES ANTES DEL ENVIO
  // ==========================================

  it('should prevent submission without an offer', () => {

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .not.toHaveBeenCalled();
  });

  it('should prevent submission without permission to apply', () => {

    prepareApplication();

    component.hasProfile.set(false);

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .not.toHaveBeenCalled();
  });

  it('should prevent submission when the modal is closed', () => {

    prepareApplication();

    component.modalOpen.set(false);

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .not.toHaveBeenCalled();
  });

  it('should require a CV for formal employment', () => {

    prepareApplication();

    component.cvFile.set(null);

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe(
      'Adjunta tu CV en formato PDF para continuar.'
    );

    expect(applicationServiceMock.createApplication)
      .not.toHaveBeenCalled();
  });

  it('should reject messages exceeding 2000 characters', () => {

    prepareApplication();

    component.message.set('a'.repeat(2001));

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe(
      'El mensaje no puede superar los 2000 caracteres.'
    );

    expect(applicationServiceMock.createApplication)
      .not.toHaveBeenCalled();
  });

  it('should accept a message with exactly 2000 characters', () => {

    prepareApplication();

    const message = 'a'.repeat(2000);

    component.message.set(message);

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith(
        expect.objectContaining({ message }),
        expect.any(File)
      );
  });

  it('should accept an empty optional message', () => {

    prepareApplication();

    component.message.set('');

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith(
        expect.objectContaining({ message: '' }),
        expect.any(File)
      );
  });

  // ==========================================
  // 12. POSTULACION FORMAL
  // ==========================================

  it('should submit a formal application with its CV', () => {

    prepareApplication();

    const file = component.cvFile();

    component.message.set('Estoy interesado');

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith({
        jobOfferId: 1,
        message: 'Estoy interesado',
        skills: profile.skills,
        experience: profile.experience,
        availability: profile.availability
      }, file);
  });

  const optionalFields = [
    { name: 'message', max: 2000 },
    { name: 'skillsSummary', max: 1000 },
    { name: 'experienceSummary', max: 2000 },
    { name: 'availabilitySummary', max: 100 }
  ] as const;

  it.each(optionalFields)('should reject edge whitespace in $name for both employment types', ({ name }) => {
    for (const offer of [formalOffer, informalOffer]) {
      for (const value of [' Texto', 'Texto ', '   ']) {
        prepareApplication(offer);
        component[name].set(value);
        component.submitApplication();
        component.confirmation.confirm();
        expect(component.applicationError()).toContain('espacios');
        expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
      }
    }
  });

  it.each(optionalFields)('should enforce the maximum length of $name', ({ name, max }) => {
    prepareApplication();
    component[name].set('a'.repeat(max + 1));
    component.submitApplication();
    component.confirmation.confirm();
    expect(component.applicationError()).toContain(String(max));
    expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
    component[name].set('a'.repeat(max));
    component.submitApplication();
    component.confirmation.confirm();
    expect(applicationServiceMock.createApplication).toHaveBeenCalledTimes(1);
  });

  it('should reject an empty CV at selection and before sending', () => {
    prepareApplication();
    const file = createPdf('cv.pdf', 0);
    const { input, event } = createFileEvent(file);
    component.onCvSelected(event);
    expect(component.cvFile()).toBeNull();
    expect(component.applicationError()).toBe('El CV no puede estar vacío.');
    expect(input.value).toBe('');
    component.cvFile.set(file);
    component.submitApplication();
    component.confirmation.confirm();
    expect(component.applicationError()).toBe('El CV no puede estar vacío.');
    expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
  });

  it('should reject an invalid CV even if assigned without using the file selector', () => {
    prepareApplication();
    component.cvFile.set(createPdf('cv.exe', 100, 'application/pdf'));
    component.submitApplication();
    component.confirmation.confirm();
    expect(component.applicationError()).toBe('Adjunta un archivo PDF válido.');
    expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
  });

  it('should store the registered application', () => {

    prepareApplication();

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.application()).toEqual(application);
  });

  it('should display a successful application message', () => {

    prepareApplication();

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationSuccess()).toBe(
      'Tu postulación fue enviada correctamente.'
    );
  });

  it('should close the modal after successful submission', () => {

    prepareApplication();

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.modalOpen()).toBe(false);
    expect(component.submitting()).toBe(false);
    expect(component.message()).toBe('');
  });

  it('should prevent another application after successful submission', () => {

    prepareApplication();

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.canApply()).toBe(false);

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledTimes(1);
  });

  // ==========================================
  // 13. POSTULACION INFORMAL
  // ==========================================

  it('should submit an informal application without a CV', () => {

    prepareApplication(informalOffer);

    component.cvFile.set(null);

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith({
        jobOfferId: 2,
        message: '',
        skills: profile.skills,
        experience: profile.practicalExperience,
        availability: profile.availability
      }, null);
  });

  it('should not send a CV for informal employment even if selected', () => {

    prepareApplication(informalOffer);

    component.cvFile.set(createPdf());

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          jobOfferId: 2
        }),
        null
      );
  });

  it('should allow optional profile summaries to be empty', () => {

    prepareApplication(informalOffer);

    component.skillsSummary.set('');
    component.experienceSummary.set('');
    component.availabilitySummary.set('');

    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledWith({
        jobOfferId: 2,
        message: '',
        skills: '',
        experience: '',
        availability: ''
      }, null);
  });

  // ==========================================
  // 14. CONTROL DE SOLICITUDES SIMULTANEAS
  // ==========================================

  it('should track application submission progress', () => {

    prepareApplication();

    const response = new Subject<Application>();

    applicationServiceMock.createApplication
      .mockReturnValue(response.asObservable());

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.submitting()).toBe(true);
    expect(component.canApply()).toBe(false);

    response.next(application);
    response.complete();

    expect(component.submitting()).toBe(false);
  });

  it('should prevent duplicated submission requests', () => {

    prepareApplication();

    const response = new Subject<Application>();

    applicationServiceMock.createApplication
      .mockReturnValue(response.asObservable());

    component.submitApplication();
    component.confirmation.confirm();
    component.submitApplication();
    component.confirmation.confirm();

    expect(applicationServiceMock.createApplication)
      .toHaveBeenCalledTimes(1);

    response.next(application);
    response.complete();
  });

  it('should clear previous messages before submission', () => {

    prepareApplication();

    component.applicationError.set('Error anterior');
    component.applicationSuccess.set('Mensaje anterior');

    const response = new Subject<Application>();

    applicationServiceMock.createApplication
      .mockReturnValue(response.asObservable());

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe('');
    expect(component.applicationSuccess()).toBe('');

    response.next(application);
    response.complete();
  });

  // ==========================================
  // 15. ERRORES DE POSTULACION
  // ==========================================

  const recoverableErrors = [
    {
      status: 400,
      message: 'Revisa los datos ingresados.'
    },
    {
      status: 401,
      message: 'Tu sesión ha expirado. Inicia sesión nuevamente.'
    },
    {
      status: 403,
      message: 'No tienes permiso para realizar esta postulación.'
    },
    {
      status: 404,
      message: 'No se encontró la oferta o tu perfil profesional.'
    }
  ];

  it.each(recoverableErrors)(
    'should handle submission HTTP error $status',
    ({ status, message }) => {

      prepareApplication();

      applicationServiceMock.createApplication
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.submitApplication();
      component.confirmation.confirm();

      expect(component.applicationError()).toBe(message);
      expect(component.submitting()).toBe(false);
      expect(component.modalOpen()).toBe(true);
      expect(component.application()).toBeNull();
      expect(component.applicationSuccess()).toBe('');
    }
  );

  it('should display the API validation message for HTTP 400', () => {

    prepareApplication();

    applicationServiceMock.createApplication
      .mockReturnValue(
        throwError(() => httpError(400, {
          message: 'El documento CV no es valido.'
        }))
      );

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe(
      'El documento CV no es valido.'
    );
  });

  it('should preserve application information after a validation error', () => {

    prepareApplication();

    const file = component.cvFile();

    component.message.set('Mensaje de prueba');

    applicationServiceMock.createApplication
      .mockReturnValue(
        throwError(() => httpError(400))
      );

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.message()).toBe('Mensaje de prueba');
    expect(component.cvFile()).toBe(file);
  });

  it('should handle application conflicts and verify history', () => {

    prepareApplication();

    applicationServiceMock.createApplication
      .mockReturnValue(
        throwError(() => httpError(409))
      );

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([application]));

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.modalOpen()).toBe(false);
    expect(component.submitting()).toBe(false);

    expect(component.applicationError()).toBe(
      'No se pudo registrar la postulación. Es posible que ya hayas postulado o que la oferta no esté disponible.'
    );

    expect(applicationServiceMock.getMyApplications)
      .toHaveBeenCalledTimes(1);

    expect(component.application()).toEqual(application);
    expect(component.canApply()).toBe(false);
  });

  it.each([0, 413, 422, 429, 500, 503])(
    'should verify application history after HTTP error %i',
    status => {

      prepareApplication();

      applicationServiceMock.createApplication
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.submitApplication();
      component.confirmation.confirm();

      expect(component.modalOpen()).toBe(false);
      expect(component.submitting()).toBe(false);

      expect(component.applicationError()).toBe(
        'No se pudo confirmar el registro. Verifica tu historial antes de volver a intentarlo.'
      );

      expect(applicationServiceMock.getMyApplications)
        .toHaveBeenCalledTimes(1);
    }
  );

  it('should handle generic submission errors', () => {

    prepareApplication();

    applicationServiceMock.createApplication
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe(
      'No se pudo confirmar el registro. Verifica tu historial antes de volver a intentarlo.'
    );

    expect(component.submitting()).toBe(false);
    expect(component.modalOpen()).toBe(false);
  });

  it('should allow retrying after a recoverable validation error', () => {

    prepareApplication();

    applicationServiceMock.createApplication
      .mockReturnValueOnce(
        throwError(() => httpError(400))
      );

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).not.toBe('');

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.applicationError()).toBe('');

    expect(component.applicationSuccess()).toBe(
      'Tu postulación fue enviada correctamente.'
    );
  });

  it('should block applying when history verification fails after submission', () => {

    prepareApplication();

    applicationServiceMock.createApplication
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.submitApplication();
    component.confirmation.confirm();

    expect(component.verificationError()).not.toBe('');
    expect(component.canApply()).toBe(false);
  });

  // ==========================================
  // 16. RESPUESTAS OBSOLETAS DE POSTULACION
  // ==========================================

  it('should ignore successful submission responses from previous offers', () => {

    component.ngOnInit();

    component.openModal();
    component.cvFile.set(createPdf());

    const response = new Subject<Application>();

    applicationServiceMock.createApplication
      .mockReturnValue(response.asObservable());

    component.submitApplication();
    component.confirmation.confirm();

    params.next(convertToParamMap({ id: '2' }));

    response.next(application);
    response.complete();

    expect(component.jobOffer()).toEqual(informalOffer);
    expect(component.application()).toBeNull();
    expect(component.applicationSuccess()).toBe('');
  });

  it('should ignore submission errors from previous offers', () => {

    component.ngOnInit();

    component.openModal();
    component.cvFile.set(createPdf());

    const response = new Subject<Application>();

    applicationServiceMock.createApplication
      .mockReturnValue(response.asObservable());

    component.submitApplication();
    component.confirmation.confirm();

    params.next(convertToParamMap({ id: '2' }));

    response.error(httpError(500));

    expect(component.jobOffer()).toEqual(informalOffer);
    expect(component.applicationError()).toBe('');
    expect(component.submitting()).toBe(false);
  });

  // ==========================================
  // 17. FORMATO DE ESTADOS
  // ==========================================

  it.each([
    ['ACTIVA', 'Activa'],
    ['PAUSADA', 'Pausada'],
    ['CERRADA', 'Cerrada'],
    ['PENDIENTE', 'Pendiente'],
    ['ACEPTADA', 'Aceptada'],
    ['RECHAZADA', 'Rechazada'],
    ['CANCELADA', 'Cancelada'],
    ['activa', 'Activa'],
    ['aCtIvA', 'Activa'],
    ['', '']
  ])(
    'should format status %j',
    (status, expected) => {

      expect(component.formatStatus(status))
        .toBe(expected);
    }
  );

  // ==========================================
  // 18. FORMATO DE SALARIO
  // ==========================================

  it('should display negotiable salary when salary is null', () => {

    expect(component.formatSalary(null))
      .toBe('A convenir');
  });

  it('should display negotiable salary when salary is undefined', () => {

    expect(
      component.formatSalary(
        undefined as unknown as null
      )
    ).toBe('A convenir');
  });

  it.each([0, 100, 1500, 1500.5, 2500.75, 100000])(
    'should format salary %i in Peruvian soles',
    salary => {

      const expected = new Intl.NumberFormat(
        'es-PE',
        {
          style: 'currency',
          currency: 'PEN',
          minimumFractionDigits: 2
        }
      ).format(salary);

      expect(component.formatSalary(salary))
        .toBe(expected);
    }
  );

  // ==========================================
  // 19. TIPO DE EMPLEO
  // ==========================================

  it('should format formal employment', () => {

    expect(component.formatEmploymentType('FORMAL'))
      .toBe('Formal');
  });

  it('should format informal employment', () => {

    expect(component.formatEmploymentType('INFORMAL'))
      .toBe('Informal');
  });

  it('should format unclassified employment', () => {

    expect(component.formatEmploymentType(null))
      .toBe('Pendiente de clasificación');
  });

  // ==========================================
  // 20. INICIALES
  // ==========================================

  it.each([
    ['Carlos Quispe', 'CQ'],
    ['Tech Apurimac', 'TA'],
    ['  Carlos   Quispe  ', 'CQ'],
    ['Ana', 'A'],
    ['Juan Carlos Perez', 'JC'],
    ['ana huaman', 'AH'],
    ['José Pérez', 'JP'],
    ['Ángel Ñahui', 'ÁÑ'],
    ['', ''],
    ['   ', ''],
    ['Carlos\tQuispe', 'CQ'],
    ['Carlos\nQuispe', 'CQ']
  ])(
    'should generate initials for %j',
    (name, expected) => {

      expect(component.getInitials(name))
        .toBe(expected);
    }
  );


  it('should confirm before sending an application and retain its message and CV on cancel', () => {
    prepareApplication();
    component.message.set('Me interesa la oferta');
    const selectedCv = component.cvFile();
    component.submitApplication();
    expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Enviar postulación?');
    component.confirmation.cancel();
    expect(component.modalOpen()).toBe(true);
    expect(component.message()).toBe('Me interesa la oferta');
    expect(component.cvFile()).toBe(selectedCv);
    component.submitApplication();
    component.confirmation.confirm();
    expect(applicationServiceMock.createApplication).toHaveBeenCalledTimes(1);
  });

  it('should discard a pending confirmation when navigating to another offer', () => {
    component.ngOnInit();
    prepareApplication();
    component.submitApplication();
    expect(component.confirmation.prompt()).not.toBeNull();
    params.next(convertToParamMap({ id: '2' }));
    expect(component.confirmation.prompt()).toBeNull();
    component.confirmation.confirm();
    expect(applicationServiceMock.createApplication).not.toHaveBeenCalled();
  });

});
