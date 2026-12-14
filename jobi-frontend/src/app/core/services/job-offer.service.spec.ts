import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { JobOfferService } from './job-offer.service';
import { JobOfferResponse } from '../api/generated/model/jobOfferResponse';

import {
  JobOfferRequest,
  JobOfferUpdateRequest
} from '../models/job-offer.model';

describe('JobOfferService', () => {
  let service: JobOfferService;
  let http: HttpTestingController;

  const offer: JobOfferResponse = {
    id: 1,
    employerId: 2,
    companyName: 'Tech Apurimac',
    title: 'Desarrollador Junior',
    description: 'Desarrollo de aplicaciones web',
    category: 'Tecnologia',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'Tiempo completo',
    salary: 1500,
    salaryType: 'MENSUAL',
    publishedAt: '2026-12-01T10:00:00',
    deadline: '2026-12-30',
    status: 'ACTIVA'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(JobOfferService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should list job offers', () => {
    let received = false;

    service.getJobOffers().subscribe(result => {
      received = true;
      expect(result.length).toBe(1);
      expect(result[0]).toEqual(offer);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers')
    );

    expect(request.request.method).toBe('GET');

    request.flush([offer]);

    expect(received).toBe(true);
  });

  it('should return an empty list when there are no offers', () => {
    service.getJobOffers().subscribe(result => {
      expect(result).toEqual([]);
    });

    http.expectOne(
      req => req.url.endsWith('/job-offers')
    ).flush([]);
  });

  it('should send supported search filters correctly', () => {
    service.searchJobOffers({
      keyword: 'diseño',
      category: 'Diseño',
      employmentType: 'FORMAL',
      minSalary: 0,
      maxSalary: 5000,
      location: '',
      unclassified: undefined
    }).subscribe(result => {
      expect(result).toEqual([]);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/search')
    );

    const url = new URL(
      request.request.urlWithParams,
      'http://localhost'
    );

    expect(request.request.method).toBe('GET');
    expect(url.searchParams.get('keyword')).toBe('diseño');
    expect(url.searchParams.get('category')).toBe('Diseño');
    expect(url.searchParams.get('employmentType')).toBe('FORMAL');
    expect(url.searchParams.get('minSalary')).toBe('0');
    expect(url.searchParams.get('maxSalary')).toBe('5000');
    expect(url.searchParams.has('location')).toBe(false);
    expect(url.searchParams.has('unclassified')).toBe(false);

    request.flush([]);
  });

  it('should ignore empty and undefined filters', () => {
    service.searchJobOffers({
      keyword: '   ',
      category: '',
      location: undefined,
      minSalary: undefined
    }).subscribe();

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/search')
    );

    expect(request.request.params.keys()).toEqual([]);

    request.flush([]);
  });

  it('should map search results', () => {
    service.searchJobOffers({
      keyword: 'Java'
    }).subscribe(result => {
      expect(result).toEqual([offer]);
    });

    http.expectOne(
      req => req.url.endsWith('/job-offers/search')
    ).flush([offer]);
  });

  it('should find a job offer by id', () => {
    service.getJobOfferById(1).subscribe(result => {
      expect(result).toEqual(offer);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    );

    expect(request.request.method).toBe('GET');

    request.flush(offer);
  });

  it('should create a job offer', () => {
    const data: JobOfferRequest = {
      employerId: 2,
      title: 'Desarrollador Junior',
      description: 'Desarrollo de aplicaciones web',
      category: 'Tecnologia',
      location: 'Abancay',
      modality: 'PRESENCIAL',
      employmentType: 'FORMAL',
      availability: 'Tiempo completo',
      salary: 1500,
      salaryType: 'MENSUAL',
      deadline: '2026-12-30'
  };

    service.createJobOffer(data).subscribe(result => {
      expect(result).toEqual(offer);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers')
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(data);

    request.flush(offer);
  });

  it('should update the employment type', () => {
    service.updateEmploymentType(1, 'INFORMAL')
      .subscribe(result => {
        expect(result.employmentType).toBe('INFORMAL');
      });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1/employment-type')
    );

    expect(request.request.method).toBe('PATCH');

    expect(request.request.body).toEqual({
      employmentType: 'INFORMAL'
    });

    request.flush({
      ...offer,
      employmentType: 'INFORMAL'
    });
  });

  it('should update a job offer', () => {
    const data: JobOfferUpdateRequest = {
  title: 'Desarrollador Senior',
  description: 'Desarrollo de sistemas',
  category: 'Tecnologia',
  location: 'Abancay',
  modality: 'PRESENCIAL',
  availability: 'Tiempo completo',
  salary: 3000,
  salaryType: 'MENSUAL',
  deadline: '2026-12-30'
};

    service.updateJobOffer(1, data).subscribe(result => {
      expect(result.title).toBe('Desarrollador Senior');
      expect(result.salary).toBe(3000);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(data);

    request.flush({
      ...offer,
      title: 'Desarrollador Senior',
      salary: 3000
    });
  });

  it('should update the job offer status', () => {
    service.updateStatus(1, 'PAUSADA').subscribe(result => {
      expect(result.status).toBe('PAUSADA');
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1/status')
    );

    expect(request.request.method).toBe('PATCH');

    expect(request.request.body).toEqual({
      status: 'PAUSADA'
    });

    request.flush({
      ...offer,
      status: 'PAUSADA'
    });
  });

  it('should delete a job offer', () => {
    let completed = false;

    service.deleteJobOffer(1).subscribe(result => {
      expect(result).toBeUndefined();
      completed = true;
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    );

    expect(request.request.method).toBe('DELETE');

    request.flush(null, {
      status: 204,
      statusText: 'No Content'
    });

    expect(completed).toBe(true);
  });

  it('should find an employer job offer by id', () => {
    service.getEmployerJobOfferById(1).subscribe(result => {
      expect(result).toEqual(offer);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    );

    expect(request.request.method).toBe('GET');

    request.flush(offer);
  });

  it('should list job offers by employer', () => {
    service.getJobOffersByEmployer(2).subscribe(result => {
      expect(result.length).toBe(1);
      expect(result[0].employerId).toBe(2);
    });

    const request = http.expectOne(
      req => req.url.endsWith('/job-offers/employer/2')
    );

    expect(request.request.method).toBe('GET');

    request.flush([offer]);
  });

  it('should map missing optional employer fields to null', () => {
    const response: JobOfferResponse = {
      id: 1,
      employerId: 2,
      title: 'Ayudante',
      description: 'Trabajo ocasional',
      category: 'Servicios',
      location: 'Abancay',
      modality: 'PRESENCIAL',
      publishedAt: '2026-12-01T10:00:00',
      status: 'ACTIVA'
    };

    service.getEmployerJobOfferById(1).subscribe(result => {
      expect(result.companyName).toBeNull();
      expect(result.employmentType).toBeNull();
      expect(result.availability).toBeNull();
      expect(result.salary).toBeNull();
      expect(result.salaryType).toBeNull();
      expect(result.deadline).toBeNull();
    });

    http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    ).flush(response);
  });

  it('should map missing company name to an empty string', () => {
    service.getJobOfferById(1).subscribe(result => {
      expect(result.companyName).toBe('');
    });

    http.expectOne(
      req => req.url.endsWith('/job-offers/1')
    ).flush({
      ...offer,
      companyName: undefined
    });
  });

  const requiredFields = [
    'id',
    'employerId',
    'title',
    'description',
    'category',
    'location',
    'modality',
    'publishedAt',
    'status'
  ] as const;

  requiredFields.forEach(field => {
    it(`should reject an offer without ${field}`, () => {
      let receivedError = false;

      service.getJobOfferById(1).subscribe({
        next: () => {
          throw new Error('Expected an incomplete response error');
        },
        error: error => {
          receivedError = true;

          expect(error.message).toBe(
            'La respuesta de la oferta laboral está incompleta.'
          );
        }
      });

      http.expectOne(
        req => req.url.endsWith('/job-offers/1')
      ).flush({
        ...offer,
        [field]: undefined
      });

      expect(receivedError).toBe(true);
    });
  });

  it('should propagate HTTP errors', () => {
    let receivedError = false;

    service.getJobOfferById(999).subscribe({
      next: () => {
        throw new Error('Expected HTTP error');
      },
      error: error => {
        receivedError = true;
        expect(error.status).toBe(404);
      }
    });

    http.expectOne(
      req => req.url.endsWith('/job-offers/999')
    ).flush(
      { message: 'Oferta no encontrada' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    expect(receivedError).toBe(true);
  });
});