import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG } from '../config/api.config';
import { ApplicationService } from './application.service';

describe('ApplicationService', () => {
  let service: ApplicationService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApplicationService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ApplicationService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('replaces an application CV using the authenticated multipart endpoint', () => {
    const cvFile = new File(['pdf content'], 'resume.pdf', {
      type: 'application/pdf'
    });

    service.replaceMyApplicationCv(17, cvFile).subscribe();

    const request = httpTestingController.expectOne(
      `${API_CONFIG.baseUrl}/applications/me/17/cv`
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('cv')).toBe(cvFile);
    request.flush({});
  });
});
