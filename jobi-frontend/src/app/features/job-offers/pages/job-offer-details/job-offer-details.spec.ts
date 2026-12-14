import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JobOfferDetails } from './job-offer-details';

describe('DetalleOferta', () => {
  let component: JobOfferDetails;
  let fixture: ComponentFixture<JobOfferDetails>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JobOfferDetails],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(JobOfferDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

