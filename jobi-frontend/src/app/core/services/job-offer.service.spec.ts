import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { JobOfferService } from './job-offer.service';

describe('JobOfferService', () => {
  let service: JobOfferService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(JobOfferService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('sends supported filters as optional query parameters', () => {
    service.searchJobOffers({
      keyword: 'diseño',
      category: 'Diseño',
      employmentType: 'FORMAL',
      minSalary: 0,
      maxSalary: 5000,
      location: '',
      unclassified: undefined
    }).subscribe();

    const request = httpTestingController.expectOne(
      candidate => candidate.url.endsWith('/job-offers/search')
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('keyword')).toBe('diseño');
    expect(request.request.params.get('category')).toBe('Diseño');
    expect(request.request.params.get('employmentType')).toBe('FORMAL');
    expect(request.request.params.get('minSalary')).toBe('0');
    expect(request.request.params.get('maxSalary')).toBe('5000');
    expect(request.request.params.has('location')).toBe(false);
    request.flush([]);
  });
});
