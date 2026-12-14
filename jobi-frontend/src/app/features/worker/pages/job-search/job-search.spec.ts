import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { JobSearch } from './job-search';
import { JobOfferService } from '../../../../core/services/job-offer.service';

describe('BuscarEmpleo', () => {
  let component: JobSearch;
  let fixture: ComponentFixture<JobSearch>;
  let searchJobOffers: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    searchJobOffers = vi.fn().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [JobSearch],
      providers: [
        provideRouter([]),
        {
          provide: JobOfferService,
          useValue: { searchJobOffers }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(JobSearch);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('sends search fields and salary bounds to the backend service', () => {
    searchJobOffers.mockClear();
    component.changeSearch(' backend ');
    component.changeLocation(' Lima ');
    component.changeMinimumSalary(1000);
    component.changeMaximumSalary(5000);
    component.searchJobOffers();

    expect(searchJobOffers).toHaveBeenCalledWith(expect.objectContaining({
      keyword: 'backend',
      location: 'Lima',
      minSalary: 1000,
      maxSalary: 5000
    }));
  });

  it('maps unclassified offers to a separate backend filter', () => {
    searchJobOffers.mockClear();
    component.changeEmploymentType('SIN_CLASIFICAR');

    expect(searchJobOffers).toHaveBeenCalledWith(expect.objectContaining({
      employmentType: undefined,
      unclassified: true
    }));
  });
});
