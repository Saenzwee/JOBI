import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { API_CONFIG } from '../config/api.config';
import { ApplicationService } from './application.service';
import { ApplicationResponse } from '../api/generated/model/applicationResponse';
import { ApplicationRequest } from '../models/application.model';

describe('ApplicationService', () => {
  let service: ApplicationService;
  let http: HttpTestingController;

  const baseUrl = `${API_CONFIG.baseUrl}/applications`;

  const application: ApplicationResponse = {
    id: 17,
    workerId: 1,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    occupation: 'Desarrollador',
    jobOfferId: 5,
    jobTitle: 'Desarrollador Junior',
    companyName: 'Tech Apurimac',
    employmentType: 'FORMAL',
    skillsSnapshot: 'Java, Angular, MySQL',
    experienceSnapshot: '2 años',
    availabilitySnapshot: 'Tiempo completo',
    cvAvailable: true,
    cvFileName: 'resume.pdf',
    message: 'Estoy interesado en la oferta',
    status: 'PENDIENTE',
    applicationDate: '2026-12-14T09:00:00'
  };

  const applicationRequest: ApplicationRequest = {
    jobOfferId: 5,
    message: 'Estoy interesado en la oferta',
    skills: 'Java, Angular, MySQL',
    experience: '2 años',
    availability: 'Tiempo completo'
  };

  const cvFile = new File(
    ['pdf content'],
    'resume.pdf',
    { type: 'application/pdf' }
  );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApplicationService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ApplicationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should create an application with a CV', () => {
    let received = false;

    service.createApplication(applicationRequest, cvFile)
      .subscribe(result => {
        received = true;
        expect(result).toEqual(application);
      });

    const request = http.expectOne(baseUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);

    const body = request.request.body as FormData;

    expect(body.get('cv')).toBe(cvFile);
    expect(body.has('request')).toBe(true);

    request.flush(application);

    expect(received).toBe(true);
  });

  it('should create an informal application without a CV', () => {
    const response: ApplicationResponse = {
      ...application,
      employmentType: 'INFORMAL',
      cvAvailable: false,
      cvFileName: undefined
    };

    service.createApplication(applicationRequest)
      .subscribe(result => {
        expect(result.employmentType).toBe('INFORMAL');
        expect(result.cvAvailable).toBe(false);
        expect(result.cvFileName).toBeNull();
      });

    const request = http.expectOne(baseUrl);

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.has('cv')).toBe(false);
    expect(body.has('request')).toBe(true);

    request.flush(response);
  });

  it('should handle a null CV file', () => {
    service.createApplication(applicationRequest, null)
      .subscribe(result => {
        expect(result.id).toBe(17);
      });

    const request = http.expectOne(baseUrl);

    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;

    expect(body.has('cv')).toBe(false);

    request.flush({
      ...application,
      employmentType: 'INFORMAL',
      cvAvailable: false,
      cvFileName: undefined
    });
  });

  it('should download an application CV', () => {
    const pdf = new Blob(
      ['pdf content'],
      { type: 'application/pdf' }
    );

    let received = false;

    service.downloadCv(17).subscribe(result => {
      received = true;

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe('application/pdf');
      expect(result.size).toBe(pdf.size);
    });

    const request = http.expectOne(`${baseUrl}/17/cv`);

    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    expect(request.request.headers.get('Accept'))
      .toBe('application/pdf');

    request.flush(pdf);

    expect(received).toBe(true);
  });

  it('should list all applications', () => {
    service.getApplications().subscribe(result => {
      expect(result).toEqual([application]);
    });

    const request = http.expectOne(baseUrl);

    expect(request.request.method).toBe('GET');

    request.flush([application]);
  });

  it('should return an empty application list', () => {
    service.getApplications().subscribe(result => {
      expect(result).toEqual([]);
    });

    http.expectOne(baseUrl).flush([]);
  });

  it('should find an application by id', () => {
    service.getApplicationById(17).subscribe(result => {
      expect(result).toEqual(application);
    });

    const request = http.expectOne(`${baseUrl}/17`);

    expect(request.request.method).toBe('GET');

    request.flush(application);
  });

  it('should list the current worker applications', () => {
    service.getMyApplications().subscribe(result => {
      expect(result).toEqual([application]);
    });

    const request = http.expectOne(`${baseUrl}/me`);

    expect(request.request.method).toBe('GET');

    request.flush([application]);
  });

  it('should return an empty list for a worker without applications', () => {
    service.getMyApplications().subscribe(result => {
      expect(result).toEqual([]);
    });

    http.expectOne(`${baseUrl}/me`).flush([]);
  });

  it('should find a current worker application', () => {
    service.getMyApplication(17).subscribe(result => {
      expect(result).toEqual(application);
    });

    const request = http.expectOne(`${baseUrl}/me/17`);

    expect(request.request.method).toBe('GET');

    request.flush(application);
  });

  it('should cancel a worker application', () => {
    service.cancelMyApplication(17).subscribe(result => {
      expect(result.status).toBe('CANCELADA');
    });

    const request = http.expectOne(
      `${baseUrl}/me/17/cancel`
    );

    expect(request.request.method).toBe('PATCH');

    request.flush({
      ...application,
      status: 'CANCELADA'
    });
  });

  it('should replace an application CV', () => {
    let received = false;

    service.replaceMyApplicationCv(17, cvFile)
      .subscribe(result => {
        received = true;

        expect(result.id).toBe(17);
        expect(result.cvAvailable).toBe(true);
        expect(result.cvFileName).toBe('resume.pdf');
      });

    const request = http.expectOne(
      `${baseUrl}/me/17/cv`
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeInstanceOf(FormData);

    const body = request.request.body as FormData;

    expect(body.get('cv')).toBe(cvFile);

    request.flush(application);

    expect(received).toBe(true);
  });

  it('should list applications by job offer', () => {
    service.getApplicationsByJobOffer(5)
      .subscribe(result => {
        expect(result.length).toBe(1);
        expect(result[0].jobOfferId).toBe(5);
      });

    const request = http.expectOne(
      `${baseUrl}/job-offer/5`
    );

    expect(request.request.method).toBe('GET');

    request.flush([application]);
  });

  it('should return an empty list for an offer without applications', () => {
    service.getApplicationsByJobOffer(5)
      .subscribe(result => {
        expect(result).toEqual([]);
      });

    http.expectOne(
      `${baseUrl}/job-offer/5`
    ).flush([]);
  });

  it('should accept an application', () => {
    service.updateStatus(17, 'ACEPTADA')
      .subscribe(result => {
        expect(result.status).toBe('ACEPTADA');
      });

    const request = http.expectOne(
      `${baseUrl}/17/status`
    );

    expect(request.request.method).toBe('PUT');

    expect(request.request.body).toEqual({
      status: 'ACEPTADA'
    });

    request.flush({
      ...application,
      status: 'ACEPTADA'
    });
  });

  it('should reject an application', () => {
    service.updateStatus(17, 'RECHAZADA')
      .subscribe(result => {
        expect(result.status).toBe('RECHAZADA');
      });

    const request = http.expectOne(
      `${baseUrl}/17/status`
    );

    expect(request.request.method).toBe('PUT');

    expect(request.request.body).toEqual({
      status: 'RECHAZADA'
    });

    request.flush({
      ...application,
      status: 'RECHAZADA'
    });
  });

  it('should map missing optional fields to default values', () => {
    const response: ApplicationResponse = {
      id: 17,
      workerId: 1,
      jobOfferId: 5,
      status: 'PENDIENTE',
      applicationDate: '2026-12-14T09:00:00'
    };

    service.getApplicationById(17).subscribe(result => {
      expect(result.workerFirstName).toBe('');
      expect(result.workerLastName).toBe('');
      expect(result.occupation).toBe('');
      expect(result.jobTitle).toBe('');
      expect(result.companyName).toBe('');
      expect(result.employmentType).toBeNull();
      expect(result.skillsSnapshot).toBeNull();
      expect(result.experienceSnapshot).toBeNull();
      expect(result.availabilitySnapshot).toBeNull();
      expect(result.cvAvailable).toBe(false);
      expect(result.cvFileName).toBeNull();
      expect(result.message).toBeNull();
    });

    http.expectOne(`${baseUrl}/17`).flush(response);
  });

  const validStatuses = [
    'PENDIENTE',
    'ACEPTADA',
    'RECHAZADA',
    'CANCELADA'
  ] as const;

  validStatuses.forEach(status => {
    it(`should accept the valid status ${status}`, () => {
      let received = false;

      service.getApplicationById(17)
        .subscribe(result => {
          received = true;
          expect(result.status).toBe(status);
        });

      http.expectOne(`${baseUrl}/17`).flush({
        ...application,
        status
      });

      expect(received).toBe(true);
    });
  });

  const requiredFields = [
    'id',
    'workerId',
    'jobOfferId',
    'applicationDate',
    'status'
  ] as const;

  requiredFields.forEach(field => {
    it(`should reject an application without ${field}`, () => {
      let receivedError = false;

      service.getApplicationById(17).subscribe({
        next: () => {
          throw new Error('Expected an incomplete response error');
        },
        error: error => {
          receivedError = true;

          expect(error.message).toBe(
            'La información de la postulación está incompleta.'
          );
        }
      });

      http.expectOne(`${baseUrl}/17`).flush({
        ...application,
        [field]: undefined
      });

      expect(receivedError).toBe(true);
    });
  });

  it('should reject an invalid application status', () => {
    let receivedError = false;

    service.getApplicationById(17).subscribe({
      next: () => {
        throw new Error('Expected an invalid status error');
      },
      error: error => {
        receivedError = true;

        expect(error.message).toBe(
          'La información de la postulación está incompleta.'
        );
      }
    });

    http.expectOne(`${baseUrl}/17`).flush({
      ...application,
      status: 'INVALIDO'
    });

    expect(receivedError).toBe(true);
  });

  it('should propagate a not found error', () => {
    let receivedError = false;

    service.getApplicationById(999).subscribe({
      next: () => {
        throw new Error('Expected HTTP error');
      },
      error: error => {
        receivedError = true;
        expect(error.status).toBe(404);
      }
    });

    http.expectOne(`${baseUrl}/999`).flush(
      { message: 'Postulación no encontrada' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    expect(receivedError).toBe(true);
  });

  it('should propagate a duplicate application error', () => {
    let receivedError = false;

    service.createApplication(applicationRequest, cvFile)
      .subscribe({
        next: () => {
          throw new Error('Expected duplicate application error');
        },
        error: error => {
          receivedError = true;
          expect(error.status).toBe(409);
        }
      });

    http.expectOne(baseUrl).flush(
      { message: 'Ya te has postulado a esta oferta laboral' },
      {
        status: 409,
        statusText: 'Conflict'
      }
    );

    expect(receivedError).toBe(true);
  });

  it('should propagate an unauthorized CV download error', () => {
    let receivedError = false;

    service.downloadCv(17).subscribe({
      next: () => {
        throw new Error('Expected authorization error');
      },
      error: error => {
        receivedError = true;
        expect(error.status).toBe(403);
      }
    });

    http.expectOne(`${baseUrl}/17/cv`).flush(
      new Blob(['Acceso denegado']),
      {
        status: 403,
        statusText: 'Forbidden'
      }
    );

    expect(receivedError).toBe(true);
  });
});