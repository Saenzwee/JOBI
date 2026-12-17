import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ActivatedRoute,
  provideRouter,
  convertToParamMap
} from '@angular/router';

import { of, throwError, Subject } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { EmployerApplications } from './applications';
import { EmployerContextService } from '../../services/employer-context.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { Application } from '../../../../core/models/application.model';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';

describe('EmployerApplications', () => {

  let component: EmployerApplications;

  const createObjectURL = vi.fn();
  const revokeObjectURL = vi.fn();

  const offer = {
    id: 1,
    employerId: 10,
    title: 'Desarrollador Java',
    status: 'ACTIVA',
    employmentType: 'FORMAL'
  } as EmployerJobOffer;

  const secondOffer = {
    ...offer,
    id: 2,
    title: 'Asistente administrativo',
    status: 'PAUSADA'
  } as EmployerJobOffer;

  const application = {
    id: 1,
    workerId: 3,
    jobOfferId: 1,
    workerFirstName: 'José',
    workerLastName: 'Quispe',
    occupation: 'Programador',
    jobTitle: 'Desarrollador Java',
    skillsSnapshot: 'Java y Angular',
    experienceSnapshot: 'Dos años de experiencia',
    availabilitySnapshot: 'Tiempo completo',
    employmentType: 'FORMAL',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T10:00:00',
    cvAvailable: true,
    cvFileName: 'cv-jose.pdf'
  } as Application;

  const secondApplication = {
    ...application,
    id: 2,
    workerId: 4,
    jobOfferId: 2,
    workerFirstName: 'Ana',
    workerLastName: 'Huamán',
    occupation: 'Administradora',
    jobTitle: 'Asistente administrativo',
    skillsSnapshot: 'Excel y contabilidad',
    experienceSnapshot: 'Tres años',
    availabilitySnapshot: 'Medio tiempo',
    status: 'ACEPTADA'
  } as Application;

  const contextService = {
    loadContext: vi.fn()
  };

  const applicationService = {
    getApplicationsByJobOffer: vi.fn(),
    updateStatus: vi.fn(),
    downloadCv: vi.fn()
  };

  const route = {
    snapshot: {
      queryParamMap: convertToParamMap({})
    }
  };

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

    route.snapshot.queryParamMap = convertToParamMap({});

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: [offer, secondOffer]
      })
    );

    applicationService.getApplicationsByJobOffer
      .mockImplementation((id: number) =>
        of(id === 1
          ? [application]
          : [secondApplication])
      );

    applicationService.updateStatus.mockReturnValue(
      of({
        ...application,
        status: 'ACEPTADA'
      })
    );

    applicationService.downloadCv.mockReturnValue(
      of(new Blob(['PDF'], {
        type: 'application/pdf'
      }))
    );

    TestBed.configureTestingModule({
      imports: [EmployerApplications],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: route
        },
        {
          provide: EmployerContextService,
          useValue: contextService
        },
        {
          provide: ApplicationService,
          useValue: applicationService
        }
      ]
    });

    const fixture = TestBed.createComponent(
      EmployerApplications
    );

    component = fixture.componentInstance;

    // Simulacion de las APIs del navegador.
    // No se utiliza vi.mock con importaciones relativas.

    vi.useFakeTimers();

    createObjectURL.mockReturnValue('blob:jobi-test');

    class MockURL extends URL {
      static override createObjectURL = createObjectURL;
      static override revokeObjectURL = revokeObjectURL;
    }

    vi.stubGlobal('URL', MockURL);

    vi.spyOn(
      HTMLAnchorElement.prototype,
      'click'
    ).mockImplementation(() => {});

  });

  afterEach(() => {

    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

  });

  // ==========================================
  // INICIALIZACION
  // ==========================================

  it('should create the component', () => {

    expect(component).toBeTruthy();

  });

  it('should initialize without an offer filter', () => {

    component.ngOnInit();

    expect(component.offerFilter()).toBe('');

    expect(component.offers()).toEqual([
      offer,
      secondOffer
    ]);

    expect(component.applications()).toEqual([
      application,
      secondApplication
    ]);

    expect(component.loading()).toBe(false);

  });

  it('should initialize with an offer query parameter', () => {

    route.snapshot.queryParamMap = convertToParamMap({
      offerId: '2'
    });

    component.ngOnInit();

    expect(component.offerFilter()).toBe('2');

    expect(component.filteredApplications()).toEqual([
      secondApplication
    ]);

  });

  // ==========================================
  // CARGA DE POSTULACIONES
  // ==========================================

  it('should request applications for every employer offer', () => {

    component.loadApplications();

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

  it('should combine applications from multiple offers', () => {

    component.loadApplications();

    expect(component.applications()).toEqual([
      application,
      secondApplication
    ]);

  });

  it('should handle employers without offers', () => {

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: []
      })
    );

    component.loadApplications();

    expect(component.offers()).toEqual([]);
    expect(component.applications()).toEqual([]);
    expect(component.loading()).toBe(false);

    expect(
      applicationService.getApplicationsByJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should handle offers without applications', () => {

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(of([]));

    component.loadApplications();

    expect(component.applications()).toEqual([]);
    expect(component.loading()).toBe(false);

  });

  it('should clear previous loading errors', () => {

    component.error.set('Error anterior');

    component.loadApplications();

    expect(component.error()).toBe('');

  });

  it('should track loading state', () => {

    const response = new Subject<Application[]>();

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: [offer]
      })
    );

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(response);

    component.loadApplications();

    expect(component.loading()).toBe(true);

    response.next([application]);
    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.applications()).toEqual([
      application
    ]);

  });

  const loadingErrors = [
    {
      status: 401,
      message: 'Tu sesión ha expirado. Inicia sesión nuevamente.'
    },
    {
      status: 403,
      message: 'No tienes permiso para consultar estas postulaciones.'
    },
    {
      status: 0,
      message: 'No se pudo establecer conexión con el servidor.'
    },
    {
      status: 500,
      message: 'No se pudieron cargar las postulaciones de tus ofertas.'
    }
  ];

  it.each(loadingErrors)(
    'should handle context HTTP error $status',
    ({ status, message }) => {

      contextService.loadContext.mockReturnValue(
        httpError(status)
      );

      component.loadApplications();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

      expect(
        applicationService.getApplicationsByJobOffer
      ).not.toHaveBeenCalled();

    }
  );

  it.each(loadingErrors)(
    'should handle application loading HTTP error $status',
    ({ status, message }) => {

      applicationService.getApplicationsByJobOffer
        .mockReturnValue(httpError(status));

      component.loadApplications();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

    }
  );

  it('should handle generic context errors', () => {

    contextService.loadContext.mockReturnValue(
      genericError()
    );

    component.loadApplications();

    expect(component.error()).toBe(
      'No se pudieron cargar las postulaciones de tus ofertas.'
    );

    expect(component.loading()).toBe(false);

  });

  it('should handle generic application loading errors', () => {

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(genericError());

    component.loadApplications();

    expect(component.error()).toBe(
      'No se pudieron cargar las postulaciones de tus ofertas.'
    );

    expect(component.loading()).toBe(false);

  });

  // ==========================================
  // FILTROS Y BUSQUEDA
  // ==========================================

  it('should return all applications without filters', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    expect(component.filteredApplications()).toEqual([
      application,
      secondApplication
    ]);

  });

  it('should filter applications by offer', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setOfferFilter('1');

    expect(component.filteredApplications()).toEqual([
      application
    ]);

  });

  it('should return no results for an unknown offer', () => {

    component.applications.set([application]);

    component.setOfferFilter('999');

    expect(component.filteredApplications()).toEqual([]);

  });

  it('should clear the offer filter', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setOfferFilter('1');
    component.setOfferFilter('');

    expect(component.filteredApplications()).toHaveLength(2);

  });

  it.each([
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ] as const)(
    'should filter applications by status %s',
    status => {

      const matching = {
        ...application,
        status
      };

      const nonMatching = {
        ...secondApplication,
        status: status === 'PENDIENTE'
          ? 'ACEPTADA' as const
          : 'PENDIENTE' as const
      };

      component.applications.set([
        matching,
        nonMatching
      ]);

      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe(status);

      expect(component.filteredApplications()).toEqual([
        matching
      ]);

    }
  );

  it('should reset the status filter', () => {

    component.setStatusFilter('ACEPTADA');
    component.setStatusFilter('TODAS');

    expect(component.statusFilter()).toBe('TODAS');

  });

  it('should ignore invalid status filters', () => {

    component.setStatusFilter('PENDIENTE');
    component.setStatusFilter('INVALIDO');

    expect(component.statusFilter()).toBe('PENDIENTE');

  });

  it.each([
    'jose',
    'JOSÉ',
    '  jose  ',
    'quispe',
    'programador',
    'desarrollador java',
    'angular',
    'dos anos',
    'tiempo completo'
  ])('should search applications using %s', term => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setSearchTerm(term);

    expect(component.filteredApplications()).toEqual([
      application
    ]);

  });

  it('should return no results for unmatched searches', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setSearchTerm('Python');

    expect(component.filteredApplications()).toEqual([]);

  });

  it('should clear whitespace search filters', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setSearchTerm('   ');

    expect(component.filteredApplications()).toHaveLength(2);

  });

  it('should combine offer status and search filters', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setOfferFilter('2');
    component.setStatusFilter('ACEPTADA');
    component.setSearchTerm('huaman');

    expect(component.filteredApplications()).toEqual([
      secondApplication
    ]);

  });

  it('should return no results for incompatible filters', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.setOfferFilter('1');
    component.setStatusFilter('ACEPTADA');
    component.setSearchTerm('ana');

    expect(component.filteredApplications()).toEqual([]);

  });

  // ==========================================
  // ACEPTACION Y RECHAZO
  // ==========================================

  it('should accept a pending application', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.updateStatus(application, 'ACEPTADA');
    component.confirmation.confirm();

    expect(
      applicationService.updateStatus
    ).toHaveBeenCalledWith(1, 'ACEPTADA');

    expect(component.applications()[0].status)
      .toBe('ACEPTADA');

    expect(component.applications()[1])
      .toEqual(secondApplication);

    expect(component.success()).toBe(
      'La postulación fue aceptada.'
    );

    expect(component.busyApplicationId()).toBeNull();

  });

  it('should reject a pending application', () => {

    component.applications.set([application]);

    applicationService.updateStatus.mockReturnValue(
      of({
        ...application,
        status: 'RECHAZADA'
      })
    );

    component.updateStatus(application, 'RECHAZADA');
    component.confirmation.confirm();

    expect(
      applicationService.updateStatus
    ).toHaveBeenCalledWith(1, 'RECHAZADA');

    expect(component.applications()[0].status)
      .toBe('RECHAZADA');

    expect(component.success()).toBe(
      'La postulación fue rechazada.'
    );

    expect(component.busyApplicationId()).toBeNull();

  });

  it('should update the selected application', () => {

    component.applications.set([application]);

    component.selectedApplication.set(application);

    component.updateStatus(application, 'ACEPTADA');
    component.confirmation.confirm();

    expect(component.selectedApplication()?.status)
      .toBe('ACEPTADA');

  });

  it('should preserve a different selected application', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.selectedApplication.set(secondApplication);

    component.updateStatus(application, 'ACEPTADA');
    component.confirmation.confirm();

    expect(component.selectedApplication())
      .toEqual(secondApplication);

  });

  it('should clear previous action messages', () => {

    component.actionError.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<Application>();

    applicationService.updateStatus.mockReturnValue(
      response
    );

    component.updateStatus(application, 'ACEPTADA');
    component.confirmation.confirm();

    expect(component.actionError()).toBe('');
    expect(component.success()).toBe('');
    expect(component.busyApplicationId()).toBe(1);

    response.next({
      ...application,
      status: 'ACEPTADA'
    });

    response.complete();

    expect(component.busyApplicationId()).toBeNull();

  });

  it.each([
    {
      status: 409,
      message: 'Esta postulación ya no está pendiente o su oferta no está activa.'
    },
    {
      status: 403,
      message: 'No tienes permiso para gestionar esta postulación.'
    },
    {
      status: 500,
      message: 'No se pudo actualizar la postulación. Inténtalo nuevamente.'
    }
  ])(
    'should handle status update HTTP error $status',
    ({ status, message }) => {

      component.applications.set([application]);

      applicationService.updateStatus.mockReturnValue(
        httpError(status)
      );

      component.updateStatus(application, 'ACEPTADA');
      component.confirmation.confirm();

      expect(component.actionError()).toBe(message);
      expect(component.busyApplicationId()).toBeNull();
      expect(component.success()).toBe('');

      expect(component.applications()).toEqual([
        application
      ]);

    }
  );

  it('should handle generic status update errors', () => {

    applicationService.updateStatus.mockReturnValue(
      genericError()
    );

    component.updateStatus(application, 'RECHAZADA');
    component.confirmation.confirm();

    expect(component.actionError()).toBe(
      'No se pudo actualizar la postulación. Inténtalo nuevamente.'
    );

    expect(component.busyApplicationId()).toBeNull();

  });

  // ==========================================
  // DESCARGA DE CV
  // ==========================================

  it('should prevent CV downloads for informal applications', () => {

    component.downloadCv({
      ...application,
      employmentType: 'INFORMAL'
    });

    expect(applicationService.downloadCv)
      .not.toHaveBeenCalled();

    expect(createObjectURL)
      .not.toHaveBeenCalled();

  });

  it('should prevent CV downloads when unavailable', () => {

    component.downloadCv({
      ...application,
      cvAvailable: false
    });

    expect(applicationService.downloadCv)
      .not.toHaveBeenCalled();

    expect(createObjectURL)
      .not.toHaveBeenCalled();

  });

  it('should prevent simultaneous CV downloads', () => {

    component.downloadingCvId.set(2);

    component.downloadCv(application);

    expect(applicationService.downloadCv)
      .not.toHaveBeenCalled();

    expect(createObjectURL)
      .not.toHaveBeenCalled();

  });

  it('should download a formal application CV', () => {

    const blob = new Blob(['PDF'], {
      type: 'application/pdf'
    });

    applicationService.downloadCv.mockReturnValue(
      of(blob)
    );

    component.downloadCv(application);

    expect(applicationService.downloadCv)
      .toHaveBeenCalledWith(1);

    expect(createObjectURL)
      .toHaveBeenCalledWith(blob);

    expect(HTMLAnchorElement.prototype.click)
      .toHaveBeenCalledTimes(1);

    const link = vi.mocked(
      HTMLAnchorElement.prototype.click
    ).mock.contexts[0] as HTMLAnchorElement;

    expect(link.download).toBe('cv-jose.pdf');

    expect(link.href).toBe('blob:jobi-test');

    expect(document.body.contains(link)).toBe(false);

    expect(component.downloadingCvId()).toBeNull();

  });

  it('should generate a default CV filename', () => {

    const blob = new Blob(['PDF'], {
      type: 'application/pdf'
    });

    applicationService.downloadCv.mockReturnValue(
      of(blob)
    );

    component.downloadCv({
      ...application,
      cvFileName: null
    });

    expect(createObjectURL)
      .toHaveBeenCalledWith(blob);

    expect(HTMLAnchorElement.prototype.click)
      .toHaveBeenCalledTimes(1);

    const link = vi.mocked(
      HTMLAnchorElement.prototype.click
    ).mock.contexts[0] as HTMLAnchorElement;

    expect(link.download)
      .toBe('CV-postulacion-1.pdf');

  });

  it('should track CV download progress', () => {

    const response = new Subject<Blob>();

    applicationService.downloadCv.mockReturnValue(
      response
    );

    component.actionError.set('Error anterior');

    component.downloadCv(application);

    expect(component.downloadingCvId()).toBe(1);
    expect(component.actionError()).toBe('');

    response.next(new Blob(['PDF']));
    response.complete();

    expect(component.downloadingCvId()).toBeNull();

    expect(createObjectURL)
      .toHaveBeenCalledTimes(1);

  });

  it('should release the CV object URL after downloading', () => {

    component.downloadCv(application);

    expect(revokeObjectURL)
      .not.toHaveBeenCalled();

    vi.advanceTimersByTime(999);

    expect(revokeObjectURL)
      .not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(revokeObjectURL)
      .toHaveBeenCalledWith('blob:jobi-test');

    expect(revokeObjectURL)
      .toHaveBeenCalledTimes(1);

  });

  it.each([
    {
      status: 403,
      message: 'No tienes permiso para descargar el CV de esta postulación.'
    },
    {
      status: 404,
      message: 'No se pudo descargar el CV. Inténtalo nuevamente.'
    },
    {
      status: 500,
      message: 'No se pudo descargar el CV. Inténtalo nuevamente.'
    }
  ])(
    'should handle CV download HTTP error $status',
    ({ status, message }) => {

      applicationService.downloadCv.mockReturnValue(
        httpError(status)
      );

      component.downloadCv(application);

      expect(component.actionError()).toBe(message);
      expect(component.downloadingCvId()).toBeNull();

      expect(createObjectURL)
        .not.toHaveBeenCalled();

      expect(HTMLAnchorElement.prototype.click)
        .not.toHaveBeenCalled();

    }
  );

  it('should handle generic CV download errors', () => {

    applicationService.downloadCv.mockReturnValue(
      genericError()
    );

    component.downloadCv(application);

    expect(component.actionError()).toBe(
      'No se pudo descargar el CV. Inténtalo nuevamente.'
    );

    expect(component.downloadingCvId()).toBeNull();

    expect(createObjectURL)
      .not.toHaveBeenCalled();

  });

  // ==========================================
  // INFORMACION DE OFERTAS
  // ==========================================

  it('should return an existing offer title', () => {

    component.offers.set([offer, secondOffer]);

    expect(component.getOfferTitle(2))
      .toBe('Asistente administrativo');

  });

  it('should return a default title for unknown offers', () => {

    expect(component.getOfferTitle(999))
      .toBe('Oferta laboral');

  });

  it('should identify active offers', () => {

    component.offers.set([offer, secondOffer]);

    expect(component.isOfferActive(1)).toBe(true);

  });

  it('should identify paused offers', () => {

    component.offers.set([offer, secondOffer]);

    expect(component.isOfferActive(2)).toBe(false);

  });

  it('should identify closed offers', () => {

    component.offers.set([
      {
        ...offer,
        status: 'CERRADA'
      }
    ]);

    expect(component.isOfferActive(1)).toBe(false);

  });

  it('should return false for unknown offers', () => {

    expect(component.isOfferActive(999)).toBe(false);

  });

  // ==========================================
  // FORMATEO
  // ==========================================

  it.each([
    ['Carlos Quispe', 'CQ'],
    ['  Carlos   Quispe  ', 'CQ'],
    ['Ana', 'A'],
    ['Juan Carlos Perez', 'JC'],
    ['ana huaman', 'AH'],
    ['', 'U'],
    ['   ', 'U']
  ])(
    'should generate initials for "%s"',
    (name, expected) => {

      expect(component.getInitials(name))
        .toBe(expected);

    }
  );

  it('should format valid dates', () => {

    const date = '2026-12-14T10:00:00';

    const expected = new Intl.DateTimeFormat('es-PE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(new Date(date));

    expect(component.formatDate(date)).toBe(expected);

  });

  it('should handle invalid dates', () => {

    expect(component.formatDate('invalid-date'))
      .toBe('Fecha no disponible');

  });


  it('should not change a candidature until the employer confirms', () => {
    component.applications.set([application]);
    component.updateStatus(application, 'RECHAZADA');
    expect(component.confirmation.prompt()?.danger).toBe(true);
    expect(applicationService.updateStatus).not.toHaveBeenCalled();
    component.confirmation.cancel();
    expect(component.applications()).toEqual([application]);
    component.updateStatus(application, 'ACEPTADA');
    component.confirmation.confirm();
    component.confirmation.confirm();
    expect(applicationService.updateStatus).toHaveBeenCalledTimes(1);
  });

});