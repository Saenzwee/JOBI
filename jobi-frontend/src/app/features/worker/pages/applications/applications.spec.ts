import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { Applications } from './applications';

import {
  Application,
  ApplicationStatus
} from '../../../../core/models/application.model';

import {
  ApplicationService
} from '../../../../core/services/application.service';

describe('WorkerApplications', () => {

  let component: Applications;

  const pendingApplication: Application = {
    id: 1,
    workerId: 3,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    occupation: 'Desarrollador de software',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    employmentType: 'FORMAL',
    skillsSnapshot: 'Java, Angular, MySQL',
    experienceSnapshot: 'Dos años de experiencia',
    availabilitySnapshot: 'Tiempo completo',
    cvAvailable: true,
    cvFileName: 'cv-carlos.pdf',
    message: 'Estoy interesado en la oferta.',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T10:00:00'
  };

  const acceptedApplication: Application = {
    ...pendingApplication,
    id: 2,
    jobOfferId: 2,
    status: 'ACEPTADA'
  };

  const rejectedApplication: Application = {
    ...pendingApplication,
    id: 3,
    jobOfferId: 3,
    status: 'RECHAZADA'
  };

  const cancelledApplication: Application = {
    ...pendingApplication,
    id: 4,
    jobOfferId: 4,
    status: 'CANCELADA'
  };

  const informalApplication: Application = {
    ...pendingApplication,
    id: 5,
    jobOfferId: 5,
    employmentType: 'INFORMAL',
    cvAvailable: false,
    cvFileName: null
  };

  const cancellationResponse: Application = {
    ...pendingApplication,
    status: 'CANCELADA'
  };

  const replacementResponse: Application = {
    ...pendingApplication,
    cvAvailable: true,
    cvFileName: 'nuevo-cv.pdf'
  };

  const allApplications: Application[] = [
    pendingApplication,
    acceptedApplication,
    rejectedApplication,
    cancelledApplication
  ];

  const pdfBlob = new Blob(
    ['%PDF-1.7 documento de prueba'],
    { type: 'application/pdf' }
  );

  const applicationServiceMock = {
    getMyApplications: vi.fn(),
    cancelMyApplication: vi.fn(),
    downloadCv: vi.fn(),
    replaceMyApplicationCv: vi.fn()
  };

  const createObjectURL = vi.fn();
  const revokeObjectURL = vi.fn();

  function httpError(status: number): HttpErrorResponse {

    return new HttpErrorResponse({
      status,
      statusText: 'Error de prueba'
    });
  }

  function createPdf(
    name = 'nuevo-cv.pdf',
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

  function prepareCancellation(): void {

    component.loadApplications();

    component.openConfirmation(
      pendingApplication
    );
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([...allApplications]));

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(of(cancellationResponse));

    applicationServiceMock.downloadCv
      .mockReturnValue(of(pdfBlob));

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(of(replacementResponse));

    await TestBed.configureTestingModule({
      imports: [Applications],
      providers: [
        provideRouter([]),
        {
          provide: ApplicationService,
          useValue: applicationServiceMock
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(
      Applications
    );

    component = fixture.componentInstance;

    vi.useFakeTimers();

    createObjectURL.mockReturnValue(
      'blob:jobi-test'
    );

    class MockURL extends URL {

      static override createObjectURL =
        createObjectURL;

      static override revokeObjectURL =
        revokeObjectURL;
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
  // 1. INICIALIZACIÓN
  // ==========================================

  it('should create the component', () => {

    expect(component).toBeTruthy();
  });

  it('should initialize with an empty application list', () => {

    expect(component.applications()).toEqual([]);
  });

  it('should initialize with loading enabled', () => {

    expect(component.loading()).toBe(true);
  });

  it('should initialize without messages', () => {

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
    expect(component.cvError()).toBe('');
  });

  it('should initialize with all applications selected', () => {

    expect(component.filter()).toBe('TODAS');
  });

  it('should initialize without cancellation confirmation', () => {

    expect(component.selectedApplication()).toBeNull();
    expect(component.cancelling()).toBe(false);
  });

  it('should initialize without CV operations', () => {

    expect(component.downloadingCvId()).toBeNull();
    expect(component.replacingCvId()).toBeNull();
  });

  it('should load applications on initialization', () => {

    component.ngOnInit();

    expect(
      applicationServiceMock.getMyApplications
    ).toHaveBeenCalledTimes(1);

    expect(component.applications())
      .toEqual(allApplications);
  });

  // ==========================================
  // 2. INDICADORES
  // ==========================================

  it('should initialize all counters with zero', () => {

    expect(component.total()).toBe(0);
    expect(component.pending()).toBe(0);
    expect(component.accepted()).toBe(0);
    expect(component.rejected()).toBe(0);
    expect(component.cancelled()).toBe(0);
  });

  it('should count all applications', () => {

    component.applications.set(allApplications);

    expect(component.total()).toBe(4);
  });

  it('should count pending applications', () => {

    component.applications.set(allApplications);

    expect(component.pending()).toBe(1);
  });

  it('should count accepted applications', () => {

    component.applications.set(allApplications);

    expect(component.accepted()).toBe(1);
  });

  it('should count rejected applications', () => {

    component.applications.set(allApplications);

    expect(component.rejected()).toBe(1);
  });

  it('should count cancelled applications', () => {

    component.applications.set(allApplications);

    expect(component.cancelled()).toBe(1);
  });

  it('should count multiple pending applications', () => {

    component.applications.set([
      ...allApplications,
      informalApplication
    ]);

    expect(component.pending()).toBe(2);
    expect(component.total()).toBe(5);
  });

  it('should recalculate counters when applications change', () => {

    component.applications.set([
      pendingApplication
    ]);

    expect(component.pending()).toBe(1);
    expect(component.cancelled()).toBe(0);

    component.applications.set([
      cancellationResponse
    ]);

    expect(component.pending()).toBe(0);
    expect(component.cancelled()).toBe(1);
  });

  const statuses: ApplicationStatus[] = [
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ];

  it.each(statuses)(
    'should count applications with status %s',
    status => {

      component.applications.set(allApplications);

      expect(
        component.countByStatus(status)
      ).toBe(1);
    }
  );

  it.each(statuses)(
    'should return zero without applications for status %s',
    status => {

      expect(
        component.countByStatus(status)
      ).toBe(0);
    }
  );

  // ==========================================
  // 3. FILTROS
  // ==========================================

  it('should expose the five application filters', () => {

    expect(component.filters).toEqual([
      { value: 'TODAS', name: 'Todas' },
      { value: 'PENDIENTE', name: 'Pendientes' },
      { value: 'ACEPTADA', name: 'Aceptadas' },
      { value: 'RECHAZADA', name: 'Rechazadas' },
      { value: 'CANCELADA', name: 'Canceladas' }
    ]);
  });

  it('should return an empty filtered list initially', () => {

    expect(component.filteredApplications())
      .toEqual([]);
  });

  it('should display all applications by default', () => {

    component.applications.set(allApplications);

    expect(component.filteredApplications())
      .toEqual(allApplications);
  });

  it.each(statuses)(
    'should filter applications by status %s',
    status => {

      component.applications.set(allApplications);

      component.changeFilter(status);

      expect(component.filter()).toBe(status);

      expect(
        component.filteredApplications()
      ).toEqual(
        allApplications.filter(
          application => application.status === status
        )
      );
    }
  );

  it('should return an empty list without matching applications', () => {

    component.applications.set([
      pendingApplication
    ]);

    component.changeFilter('ACEPTADA');

    expect(component.filteredApplications())
      .toEqual([]);
  });

  it('should restore all applications after changing the filter', () => {

    component.applications.set(allApplications);

    component.changeFilter('PENDIENTE');

    expect(component.filteredApplications())
      .toHaveLength(1);

    component.changeFilter('TODAS');

    expect(component.filteredApplications())
      .toHaveLength(4);
  });

  it('should return an empty list for an unknown filter', () => {

    component.applications.set(allApplications);

    component.changeFilter('DESCONOCIDO');

    expect(component.filteredApplications())
      .toEqual([]);
  });

  it('should preserve the original application order', () => {

    const original = [
      rejectedApplication,
      pendingApplication,
      acceptedApplication
    ];

    component.applications.set(original);

    expect(component.filteredApplications())
      .toEqual(original);
  });

  it('should include formal and informal pending applications', () => {

    component.applications.set([
      pendingApplication,
      informalApplication,
      acceptedApplication
    ]);

    component.changeFilter('PENDIENTE');

    expect(component.filteredApplications())
      .toEqual([
        pendingApplication,
        informalApplication
      ]);
  });

  // ==========================================
  // 4. CARGA DE POSTULACIONES
  // ==========================================

  it('should load worker applications successfully', () => {

    component.loadApplications();

    expect(component.applications())
      .toEqual(allApplications);

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle an empty application list', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([]));

    component.loadApplications();

    expect(component.applications()).toEqual([]);
    expect(component.total()).toBe(0);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous loading errors', () => {

    component.error.set('Error anterior');

    component.loadApplications();

    expect(component.error()).toBe('');
  });

  it('should track application loading progress', () => {

    const response = new Subject<Application[]>();

    applicationServiceMock.getMyApplications
      .mockReturnValue(response.asObservable());

    component.loadApplications();

    expect(component.loading()).toBe(true);

    response.next(allApplications);
    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.applications())
      .toEqual(allApplications);
  });

  it('should replace previous applications when reloading', () => {

    component.loadApplications();

    applicationServiceMock.getMyApplications
      .mockReturnValue(of([acceptedApplication]));

    component.loadApplications();

    expect(component.applications())
      .toEqual([acceptedApplication]);
  });

  it('should handle a missing worker profile', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => httpError(404))
      );

    component.loadApplications();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se encontró tu perfil profesional.'
    );
  });

  it.each([0, 400, 401, 403, 409, 422, 500])(
    'should handle application loading HTTP error %i',
    status => {

      applicationServiceMock.getMyApplications
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.loadApplications();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar tus postulaciones.'
      );
    }
  );

  it('should handle generic loading errors', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.loadApplications();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar tus postulaciones.'
    );
  });

  it('should preserve previous applications after loading fails', () => {

    component.loadApplications();

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.loadApplications();

    expect(component.applications())
      .toEqual(allApplications);
  });

  it('should recover after a failed application request', () => {

    applicationServiceMock.getMyApplications
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.loadApplications();

    expect(component.error()).not.toBe('');

    applicationServiceMock.getMyApplications
      .mockReturnValue(of(allApplications));

    component.loadApplications();

    expect(component.error()).toBe('');

    expect(component.applications())
      .toEqual(allApplications);
  });

  // ==========================================
  // 5. CONFIRMACIÓN DE CANCELACIÓN
  // ==========================================

  it('should open cancellation confirmation for a pending application', () => {

    component.openConfirmation(
      pendingApplication
    );

    expect(component.selectedApplication())
      .toEqual(pendingApplication);
  });

  it('should allow cancellation confirmation for informal applications', () => {

    component.openConfirmation(
      informalApplication
    );

    expect(component.selectedApplication())
      .toEqual(informalApplication);
  });

  it.each([
    acceptedApplication,
    rejectedApplication,
    cancelledApplication
  ])(
    'should prevent cancellation confirmation for $status applications',
    application => {

      component.openConfirmation(application);

      expect(component.selectedApplication())
        .toBeNull();
    }
  );

  it('should clear previous messages when opening confirmation', () => {

    component.error.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.openConfirmation(
      pendingApplication
    );

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should not cancel before confirmation', () => {

    component.openConfirmation(
      pendingApplication
    );

    expect(
      applicationServiceMock.cancelMyApplication
    ).not.toHaveBeenCalled();
  });

  it('should close cancellation confirmation', () => {

    component.openConfirmation(
      pendingApplication
    );

    component.closeConfirmation();

    expect(component.selectedApplication())
      .toBeNull();
  });

  it('should prevent closing confirmation while cancelling', () => {

    component.openConfirmation(
      pendingApplication
    );

    component.cancelling.set(true);

    component.closeConfirmation();

    expect(component.selectedApplication())
      .toEqual(pendingApplication);
  });

  it('should not cancel an application when closing confirmation', () => {

    component.openConfirmation(
      pendingApplication
    );

    component.closeConfirmation();

    expect(
      applicationServiceMock.cancelMyApplication
    ).not.toHaveBeenCalled();
  });

  // ==========================================
  // 6. CANCELACIÓN DE POSTULACIONES
  // ==========================================

  it('should prevent cancellation without a selected application', () => {

    component.confirmCancellation();

    expect(
      applicationServiceMock.cancelMyApplication
    ).not.toHaveBeenCalled();
  });

  it('should prevent cancellation while another request is active', () => {

    prepareCancellation();

    component.cancelling.set(true);

    component.confirmCancellation();

    expect(
      applicationServiceMock.cancelMyApplication
    ).not.toHaveBeenCalled();
  });

  it('should cancel a pending application', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(
      applicationServiceMock.cancelMyApplication
    ).toHaveBeenCalledWith(
      pendingApplication.id
    );
  });

  it('should update the cancelled application', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(
      component.applications().find(
        item => item.id === pendingApplication.id
      )
    ).toEqual(cancellationResponse);
  });

  it('should preserve other applications after cancellation', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(component.applications()).toEqual([
      cancellationResponse,
      acceptedApplication,
      rejectedApplication,
      cancelledApplication
    ]);
  });

  it('should update counters after cancellation', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(component.total()).toBe(4);
    expect(component.pending()).toBe(0);
    expect(component.cancelled()).toBe(2);
  });

  it('should display a successful cancellation message', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(component.success()).toBe(
      'La postulación se canceló correctamente.'
    );
  });

  it('should close confirmation after cancellation', () => {

    prepareCancellation();

    component.confirmCancellation();

    expect(component.selectedApplication())
      .toBeNull();

    expect(component.cancelling()).toBe(false);
  });

  it('should remove cancelled applications from the pending filter', () => {

    prepareCancellation();

    component.changeFilter('PENDIENTE');

    expect(component.filteredApplications())
      .toHaveLength(1);

    component.confirmCancellation();

    expect(component.filteredApplications())
      .toEqual([]);
  });

  it('should track cancellation progress', () => {

    prepareCancellation();

    const response = new Subject<Application>();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(response.asObservable());

    component.confirmCancellation();

    expect(component.cancelling()).toBe(true);

    response.next(cancellationResponse);
    response.complete();

    expect(component.cancelling()).toBe(false);
  });

  it('should prevent duplicated cancellation requests', () => {

    prepareCancellation();

    const response = new Subject<Application>();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(response.asObservable());

    component.confirmCancellation();
    component.confirmCancellation();

    expect(
      applicationServiceMock.cancelMyApplication
    ).toHaveBeenCalledTimes(1);

    response.next(cancellationResponse);
    response.complete();
  });

  it('should clear previous messages before cancellation', () => {

    prepareCancellation();

    component.error.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<Application>();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(response.asObservable());

    component.confirmCancellation();

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');

    response.next(cancellationResponse);
    response.complete();
  });

  // ==========================================
  // 7. ERRORES DE CANCELACIÓN
  // ==========================================

  it('should handle a cancellation conflict', () => {

    prepareCancellation();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(
        throwError(() => httpError(409))
      );

    component.confirmCancellation();

    expect(component.error()).toBe(
      'La postulación ya no se encuentra pendiente.'
    );

    expect(component.cancelling()).toBe(false);

    expect(component.selectedApplication())
      .toBeNull();

    expect(component.applications())
      .toEqual(allApplications);
  });

  it.each([0, 400, 401, 403, 404, 422, 500])(
    'should handle cancellation HTTP error %i',
    status => {

      prepareCancellation();

      applicationServiceMock.cancelMyApplication
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.confirmCancellation();

      expect(component.error()).toBe(
        'No se pudo confirmar la cancelación. Actualiza la lista para verificar su estado.'
      );

      expect(component.cancelling()).toBe(false);

      expect(component.selectedApplication())
        .toBeNull();

      expect(component.applications())
        .toEqual(allApplications);

      expect(component.success()).toBe('');
    }
  );

  it('should handle generic cancellation errors', () => {

    prepareCancellation();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.confirmCancellation();

    expect(component.error()).toBe(
      'No se pudo confirmar la cancelación. Actualiza la lista para verificar su estado.'
    );

    expect(component.cancelling()).toBe(false);
  });

  it('should allow retrying cancellation after an error', () => {

    prepareCancellation();

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.confirmCancellation();

    expect(component.error()).not.toBe('');

    applicationServiceMock.cancelMyApplication
      .mockReturnValue(of(cancellationResponse));

    component.openConfirmation(
      pendingApplication
    );

    component.confirmCancellation();

    expect(component.error()).toBe('');

    expect(component.success()).toBe(
      'La postulación se canceló correctamente.'
    );
  });

  // ==========================================
  // 8. FORMATO DE INICIALES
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

      expect(
        component.getInitials(name)
      ).toBe(expected);
    }
  );

  // ==========================================
  // 9. FORMATO DE ESTADOS
  // ==========================================

  it.each([
    ['PENDIENTE', 'Pendiente'],
    ['ACEPTADA', 'Aceptada'],
    ['RECHAZADA', 'Rechazada'],
    ['CANCELADA', 'Cancelada'],
    ['pendiente', 'Pendiente'],
    ['aCePtAdA', 'Aceptada'],
    ['DESCONOCIDO', 'Desconocido'],
    ['', '']
  ])(
    'should format application status %s',
    (status, expected) => {

      expect(
        component.formatStatus(status)
      ).toBe(expected);
    }
  );

  // ==========================================
  // 10. VALIDACIONES DE DESCARGA DEL CV
  // ==========================================

  it('should prevent CV download for informal applications', () => {

    component.downloadCv({
      ...informalApplication,
      cvAvailable: true
    });

    expect(
      applicationServiceMock.downloadCv
    ).not.toHaveBeenCalled();
  });

  it('should prevent CV download without employment classification', () => {

    component.downloadCv({
      ...pendingApplication,
      employmentType: null
    });

    expect(
      applicationServiceMock.downloadCv
    ).not.toHaveBeenCalled();
  });

  it('should prevent CV download when no CV is available', () => {

    component.downloadCv({
      ...pendingApplication,
      cvAvailable: false
    });

    expect(
      applicationServiceMock.downloadCv
    ).not.toHaveBeenCalled();
  });

  it('should prevent simultaneous CV downloads', () => {

    component.downloadingCvId.set(2);

    component.downloadCv(pendingApplication);

    expect(
      applicationServiceMock.downloadCv
    ).not.toHaveBeenCalled();
  });

  // ==========================================
  // 11. DESCARGA DEL CV
  // ==========================================

  it('should request the application CV', () => {

    component.downloadCv(pendingApplication);

    expect(
      applicationServiceMock.downloadCv
    ).toHaveBeenCalledWith(
      pendingApplication.id
    );
  });

  it('should create a download URL for the received blob', () => {

    component.downloadCv(pendingApplication);

    expect(createObjectURL)
      .toHaveBeenCalledWith(pdfBlob);
  });

  it('should download the CV using its original filename', () => {

    component.downloadCv(pendingApplication);

    const link = vi.mocked(
      HTMLAnchorElement.prototype.click
    ).mock.contexts[0] as HTMLAnchorElement;

    expect(link.download).toBe('cv-carlos.pdf');

    expect(link.href).toBe('blob:jobi-test');

    expect(document.body.contains(link))
      .toBe(false);
  });

  it('should use a default filename when the CV name is missing', () => {

    component.downloadCv({
      ...pendingApplication,
      cvFileName: null
    });

    const link = vi.mocked(
      HTMLAnchorElement.prototype.click
    ).mock.contexts[0] as HTMLAnchorElement;

    expect(link.download).toBe(
      'CV-postulacion-1.pdf'
    );
  });

  it('should release the download URL after one second', () => {

    component.downloadCv(pendingApplication);

    expect(revokeObjectURL)
      .not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);

    expect(revokeObjectURL)
      .toHaveBeenCalledWith('blob:jobi-test');
  });

  it('should clear the downloading identifier after success', () => {

    component.downloadCv(pendingApplication);

    expect(component.downloadingCvId())
      .toBeNull();
  });

  it('should clear previous CV errors before downloading', () => {

    component.cvError.set('Error anterior');

    component.downloadCv(pendingApplication);

    expect(component.cvError()).toBe('');
  });

  it('should track the CV download progress', () => {

    const response = new Subject<Blob>();

    applicationServiceMock.downloadCv
      .mockReturnValue(response.asObservable());

    component.downloadCv(pendingApplication);

    expect(component.downloadingCvId())
      .toBe(pendingApplication.id);

    response.next(pdfBlob);
    response.complete();

    expect(component.downloadingCvId())
      .toBeNull();
  });

  it('should prevent duplicated CV download requests', () => {

    const response = new Subject<Blob>();

    applicationServiceMock.downloadCv
      .mockReturnValue(response.asObservable());

    component.downloadCv(pendingApplication);
    component.downloadCv(pendingApplication);

    expect(
      applicationServiceMock.downloadCv
    ).toHaveBeenCalledTimes(1);

    response.next(pdfBlob);
    response.complete();
  });

  it.each(statuses)(
    'should allow downloading an available formal CV with status %s',
    status => {

      component.downloadCv({
        ...pendingApplication,
        status
      });

      expect(
        applicationServiceMock.downloadCv
      ).toHaveBeenCalledWith(1);
    }
  );

  // ==========================================
  // 12. ERRORES DE DESCARGA
  // ==========================================

  it('should handle forbidden CV downloads', () => {

    applicationServiceMock.downloadCv
      .mockReturnValue(
        throwError(() => httpError(403))
      );

    component.downloadCv(pendingApplication);

    expect(component.cvError()).toBe(
      'No tienes permiso para descargar este CV.'
    );

    expect(component.downloadingCvId())
      .toBeNull();

    expect(createObjectURL)
      .not.toHaveBeenCalled();
  });

  it.each([0, 400, 401, 404, 409, 500])(
    'should handle CV download HTTP error %i',
    status => {

      applicationServiceMock.downloadCv
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.downloadCv(pendingApplication);

      expect(component.cvError()).toBe(
        'No se pudo descargar el CV. Inténtalo nuevamente.'
      );

      expect(component.downloadingCvId())
        .toBeNull();

      expect(createObjectURL)
        .not.toHaveBeenCalled();
    }
  );

  it('should handle generic CV download errors', () => {

    applicationServiceMock.downloadCv
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.downloadCv(pendingApplication);

    expect(component.cvError()).toBe(
      'No se pudo descargar el CV. Inténtalo nuevamente.'
    );

    expect(component.downloadingCvId())
      .toBeNull();
  });

  it('should allow retrying a failed CV download', () => {

    applicationServiceMock.downloadCv
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.downloadCv(pendingApplication);

    expect(component.cvError()).not.toBe('');

    applicationServiceMock.downloadCv
      .mockReturnValue(of(pdfBlob));

    component.downloadCv(pendingApplication);

    expect(component.cvError()).toBe('');

    expect(createObjectURL)
      .toHaveBeenCalledWith(pdfBlob);
  });

  // ==========================================
  // 13. VALIDACIONES DE REEMPLAZO DEL CV
  // ==========================================

  it('should ignore file selection without a file', () => {

    const { event } = createFileEvent(null);

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).not.toHaveBeenCalled();
  });

  it('should handle an unavailable file list', () => {

    const { input, event } = createFileEvent(null);

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: null
    });

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).not.toHaveBeenCalled();
  });

  it('should prevent replacing CVs for informal applications', () => {

    const { input, event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      informalApplication,
      event
    );
    component.confirmation.confirm();

    expect(input.value).toBe('');

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).not.toHaveBeenCalled();
  });

  it('should prevent replacing CVs without employment classification', () => {

    const { input, event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      {
        ...pendingApplication,
        employmentType: null
      },
      event
    );
    component.confirmation.confirm();

    expect(input.value).toBe('');

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).not.toHaveBeenCalled();
  });

  it.each([
    acceptedApplication,
    rejectedApplication,
    cancelledApplication
  ])(
    'should prevent replacing CVs for $status applications',
    application => {

      const { input, event } = createFileEvent(
        createPdf()
      );

      component.replaceCv(application, event);
      component.confirmation.confirm();

      expect(input.value).toBe('');

      expect(
        applicationServiceMock.replaceMyApplicationCv
      ).not.toHaveBeenCalled();
    }
  );

  // ==========================================
  // 14. TAMAÑO DEL CV
  // ==========================================

  const maxSize = 5 * 1024 * 1024;

  it('should reject an empty replacement CV', () => {
    const { input, event } = createFileEvent(createPdf('cv.pdf', 0));
    component.replaceCv(pendingApplication, event);
    component.confirmation.confirm();
    expect(component.cvError()).toBe('El CV no puede estar vacío.');
    expect(input.value).toBe('');
    expect(applicationServiceMock.replaceMyApplicationCv).not.toHaveBeenCalled();
  });

  it('should prevent another replacement while a CV is being uploaded', () => {
    const { input, event } = createFileEvent(createPdf());
    component.replacingCvId.set(pendingApplication.id);
    component.replaceCv(pendingApplication, event);
    component.confirmation.confirm();
    expect(input.value).toBe('');
    expect(component.replacingCvId()).toBe(pendingApplication.id);
    expect(applicationServiceMock.replaceMyApplicationCv).not.toHaveBeenCalled();
  });

  it('should reject a CV exceeding 5 MiB', () => {

    const file = createPdf(
      'cv.pdf',
      maxSize + 1
    );

    const { input, event } = createFileEvent(file);

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.cvError()).toBe(
      'El CV no puede superar los 5 MiB.'
    );

    expect(input.value).toBe('');

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).not.toHaveBeenCalled();
  });

  it.each([
    100,
    1024,
    maxSize - 1,
    maxSize
  ])(
    'should accept a PDF with %i bytes',
    size => {

      const file = createPdf('cv.pdf', size);

      const { event } = createFileEvent(file);

      component.replaceCv(
        pendingApplication,
        event
      );
      component.confirmation.confirm();

      expect(
        applicationServiceMock.replaceMyApplicationCv
      ).toHaveBeenCalledWith(1, file);
    }
  );

  // ==========================================
  // 15. EXTENSIÓN Y TIPO MIME
  // ==========================================

  it.each([
    ['cv.docx', 'application/pdf'],
    ['cv.txt', 'text/plain'],
    ['cv.exe', 'application/pdf'],
    ['cv.pdf.exe', 'application/pdf'],
    ['cv', 'application/pdf'],
    ['cv.pdf', 'image/png'],
    ['cv.pdf', 'text/plain'],
    ['cv.pdf', 'application/octet-stream']
  ])(
    'should reject invalid CV file %s with type %s',
    (name, type) => {

      const file = createPdf(name, 100, type);

      const { input, event } = createFileEvent(file);

      component.replaceCv(
        pendingApplication,
        event
      );
      component.confirmation.confirm();

      expect(component.cvError()).toBe(
        'Adjunta un archivo PDF válido.'
      );

      expect(input.value).toBe('');

      expect(
        applicationServiceMock.replaceMyApplicationCv
      ).not.toHaveBeenCalled();
    }
  );

  it.each([
    ['cv.pdf', 'application/pdf'],
    ['CV.PDF', 'application/pdf'],
    ['cv.PdF', 'application/pdf'],
    ['mi curriculum.pdf', 'application/pdf'],
    ['cv.pdf', '']
  ])(
    'should accept CV file %s with type %s',
    (name, type) => {

      const file = createPdf(name, 100, type);

      const { event } = createFileEvent(file);

      component.replaceCv(
        pendingApplication,
        event
      );
      component.confirmation.confirm();

      expect(
        applicationServiceMock.replaceMyApplicationCv
      ).toHaveBeenCalledWith(1, file);
    }
  );

  // ==========================================
  // 16. REEMPLAZO EXITOSO DEL CV
  // ==========================================

  it('should replace the CV of a pending formal application', () => {

    component.loadApplications();

    const file = createPdf();

    const { event } = createFileEvent(file);

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).toHaveBeenCalledWith(
      pendingApplication.id,
      file
    );
  });

  it('should update the application with the server response', () => {

    component.loadApplications();

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(
      component.applications().find(
        item => item.id === pendingApplication.id
      )
    ).toEqual(replacementResponse);
  });

  it('should preserve other applications after replacing a CV', () => {

    component.loadApplications();

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.applications()).toEqual([
      replacementResponse,
      acceptedApplication,
      rejectedApplication,
      cancelledApplication
    ]);
  });

  it('should display a successful CV replacement message', () => {

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.success()).toBe(
      'El CV se reemplazó correctamente.'
    );
  });

  it('should reset the file input after replacing a CV', () => {

    const { input, event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(input.value).toBe('');
  });

  it('should clear the replacement identifier after success', () => {

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.replacingCvId())
      .toBeNull();
  });

  it('should clear previous CV errors before replacement', () => {

    component.cvError.set('Error anterior');

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.cvError()).toBe('');
  });

  it('should track CV replacement progress', () => {

    const response = new Subject<Application>();

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(response.asObservable());

    const { input, event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.replacingCvId())
      .toBe(pendingApplication.id);

    expect(input.value).not.toBe('');

    response.next(replacementResponse);
    response.complete();

    expect(component.replacingCvId())
      .toBeNull();

    expect(input.value).toBe('');
  });

  it('should allow attaching a CV to a pending formal application without an available CV', () => {

    const file = createPdf();

    const { event } = createFileEvent(file);

    component.replaceCv(
      {
        ...pendingApplication,
        cvAvailable: false,
        cvFileName: null
      },
      event
    );
    component.confirmation.confirm();

    expect(
      applicationServiceMock.replaceMyApplicationCv
    ).toHaveBeenCalledWith(1, file);
  });

  // ==========================================
  // 17. ERRORES DE REEMPLAZO DEL CV
  // ==========================================

  const replacementErrors = [
    {
      status: 400,
      message: 'El archivo no es un PDF válido o supera los 5 MiB.'
    },
    {
      status: 403,
      message: 'No tienes permiso para reemplazar este CV.'
    },
    {
      status: 404,
      message: 'No se encontró la postulación.'
    },
    {
      status: 409,
      message: 'Solo puedes reemplazar el CV mientras la postulación esté pendiente.'
    },
    {
      status: 401,
      message: 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    },
    {
      status: 413,
      message: 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    },
    {
      status: 422,
      message: 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    },
    {
      status: 500,
      message: 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    },
    {
      status: 0,
      message: 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    }
  ];

  it.each(replacementErrors)(
    'should handle CV replacement HTTP error $status',
    ({ status, message }) => {

      component.loadApplications();

      applicationServiceMock.replaceMyApplicationCv
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      const { input, event } = createFileEvent(
        createPdf()
      );

      component.replaceCv(
        pendingApplication,
        event
      );
      component.confirmation.confirm();

      expect(component.cvError()).toBe(message);

      expect(component.replacingCvId())
        .toBeNull();

      expect(input.value).toBe('');

      expect(component.applications())
        .toEqual(allApplications);

      expect(component.success()).toBe('');
    }
  );

  it('should handle generic CV replacement errors', () => {

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    const { input, event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(component.cvError()).toBe(
      'No se pudo reemplazar el CV. Inténtalo nuevamente.'
    );

    expect(component.replacingCvId())
      .toBeNull();

    expect(input.value).toBe('');
  });

  it('should preserve the original CV after a failed replacement', () => {

    component.loadApplications();

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    const { event } = createFileEvent(
      createPdf()
    );

    component.replaceCv(
      pendingApplication,
      event
    );
    component.confirmation.confirm();

    expect(
      component.applications().find(
        item => item.id === 1
      )?.cvFileName
    ).toBe('cv-carlos.pdf');
  });

  it('should allow retrying a failed CV replacement', () => {

    component.loadApplications();

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    const first = createFileEvent(createPdf());

    component.replaceCv(
      pendingApplication,
      first.event
    );
    component.confirmation.confirm();

    expect(component.cvError()).not.toBe('');

    applicationServiceMock.replaceMyApplicationCv
      .mockReturnValue(of(replacementResponse));

    const second = createFileEvent(createPdf());

    component.replaceCv(
      pendingApplication,
      second.event
    );
    component.confirmation.confirm();

    expect(component.cvError()).toBe('');

    expect(component.success()).toBe(
      'El CV se reemplazó correctamente.'
    );

    expect(component.replacingCvId())
      .toBeNull();
  });


  it('should not upload a replacement CV until confirmed and reset the input on cancel', () => {
    const file = createPdf();
    const { input, event } = createFileEvent(file);
    component.replaceCv(pendingApplication, event);
    expect(applicationServiceMock.replaceMyApplicationCv).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.detail).toBe(file.name);
    component.confirmation.cancel();
    expect(input.value).toBe('');
    expect(applicationServiceMock.replaceMyApplicationCv).not.toHaveBeenCalled();
  });

});