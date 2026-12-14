import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { JobOffersApiService } from '../api/generated/api/jobOffers.service';

import { JobOfferResponse } from '../api/generated/model/jobOfferResponse';

import {
  EmployerJobOffer,
  EmploymentType,
  JobOffer,
  JobOfferRequest,
  JobOfferSearchParams,
  JobOfferStatus,
  JobOfferUpdateRequest
} from '../models/job-offer.model';

@Injectable({
  providedIn: 'root'
})
export class JobOfferService {

  private readonly api = inject(JobOffersApiService);

  getJobOffers(): Observable<JobOffer[]> {
    return this.api.listJobOffers().pipe(
      map(offers => offers.map(offer => this.toJobOffer(offer)))
    );
  }

  searchJobOffers(filters: JobOfferSearchParams): Observable<JobOffer[]> {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([name, value]) =>
        value !== undefined &&
        value !== null &&
        !(typeof value === 'string' && value.trim() === '')
      )
    );

    return this.api.searchActiveJobOffers(params).pipe(
      map(offers => offers.map(offer => this.toJobOffer(offer)))
    );
  }

  getJobOfferById(id: number): Observable<JobOffer> {
    return this.api.findJobOfferById({ id }).pipe(
      map(offer => this.toJobOffer(offer))
    );
  }

  createJobOffer(request: JobOfferRequest): Observable<EmployerJobOffer> {
    return this.api.createJobOffer({
      jobOfferRequest: request
    }).pipe(
      map(offer => this.toEmployerJobOffer(offer))
    );
  }

  updateEmploymentType(
    id: number,
    employmentType: EmploymentType
  ): Observable<EmployerJobOffer> {
    return this.api.updateJobOfferEmploymentType({
      id,
      jobOfferEmploymentTypeRequest: { employmentType }
    }).pipe(
      map(offer => this.toEmployerJobOffer(offer))
    );
  }

    updateJobOffer(
    id: number,
    request: JobOfferUpdateRequest
  ): Observable<EmployerJobOffer> {
    return this.api.updateJobOffer({
      id,
      jobOfferUpdateRequest: request
    }).pipe(
      map(offer => this.toEmployerJobOffer(offer))
    );
  }

  updateStatus(
    id: number,
    status: JobOfferStatus
  ): Observable<EmployerJobOffer> {
    return this.api.updateJobOfferStatus({
      id,
      jobOfferStatusRequest: { status }
    }).pipe(
      map(offer => this.toEmployerJobOffer(offer))
    );
  }

  deleteJobOffer(id: number): Observable<void> {
    return this.api.deleteJobOffer({ id }).pipe(
      map(() => undefined)
    );
  }

  getEmployerJobOfferById(id: number): Observable<EmployerJobOffer> {
    return this.api.findJobOfferById({ id }).pipe(
      map(offer => this.toEmployerJobOffer(offer))
    );
  }

  getJobOffersByEmployer(
    employerId: number
  ): Observable<EmployerJobOffer[]> {
    return this.api.listJobOffersByEmployer({ employerId }).pipe(
      map(offers => offers.map(offer => this.toEmployerJobOffer(offer)))
    );
  }

  private toEmployerJobOffer(offer: JobOfferResponse): EmployerJobOffer {
    if (
      offer.id == null ||
      offer.employerId == null ||
      offer.title == null ||
      offer.description == null ||
      offer.category == null ||
      offer.location == null ||
      offer.modality == null ||
      offer.publishedAt == null ||
      offer.status == null
    ) {
      throw new Error('La respuesta de la oferta laboral está incompleta.');
    }

    return {
      id: offer.id,
      employerId: offer.employerId,
      companyName: offer.companyName ?? null,
      title: offer.title,
      description: offer.description,
      category: offer.category,
      location: offer.location,
      modality: offer.modality,
      employmentType: offer.employmentType ?? null,
      availability: offer.availability ?? null,
      salary: offer.salary ?? null,
      salaryType: offer.salaryType ?? null,
      publishedAt: offer.publishedAt,
      deadline: offer.deadline ?? null,
      status: offer.status
    };
  }

  private toJobOffer(offer: JobOfferResponse): JobOffer {
    const result = this.toEmployerJobOffer(offer);

    return {
      ...result,
      companyName: result.companyName ?? ''
    };
  }

}