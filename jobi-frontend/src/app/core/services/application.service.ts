import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  ApplicationsAndCVDocumentsApiService
} from '../api/generated/api/applicationsAndCVDocuments.service';

import {
  ApplicationResponse
} from '../api/generated/model/applicationResponse';

import {
  Application,
  ApplicationStatus,
  ApplicationStatusRequest,
  EmployerApplicationStatus,
  ApplicationRequest
} from '../models/application.model';

@Injectable({
  providedIn: 'root'
})
export class ApplicationService {

  private readonly api = inject(
    ApplicationsAndCVDocumentsApiService
  );

  createApplication(
    request: ApplicationRequest,
    cvFile?: File | null
  ): Observable<Application> {

    return this.api.createApplication(
      {
        request,
        cv: cvFile ?? undefined
      },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  downloadCv(applicationId: number): Observable<Blob> {

    return this.api.downloadApplicationCv(
      { id: applicationId },
      'body',
      false,
      { httpHeaderAccept: 'application/pdf' }
    );

  }

  getApplications(): Observable<Application[]> {

  return this.api.listApplications().pipe(
    map(applications =>
      applications.map(application =>
        this.toApplication(application)
      )
    )
  );

  }

  getApplicationById(id: number): Observable<Application> {

    return this.api.findApplicationById(
      { id },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  getMyApplications(): Observable<Application[]> {

  return this.api.listMyApplications().pipe(
    map(applications =>
      applications.map(application =>
        this.toApplication(application)
      )
    )
  );

  }

  getMyApplication(id: number): Observable<Application> {

    return this.api.findMyApplication(
      { id },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  cancelMyApplication(id: number): Observable<Application> {

    return this.api.cancelMyApplication(
      { id },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  replaceMyApplicationCv(
    id: number,
    cvFile: File
  ): Observable<Application> {

    return this.api.replaceMyApplicationCv(
      {
        id,
        cv: cvFile
      },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  getApplicationsByJobOffer(
    jobOfferId: number
  ): Observable<Application[]> {

    return this.api.listApplicationsByJobOffer(
      { jobOfferId },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(applications =>
        applications.map(application =>
          this.toApplication(application)
        )
      )
    );

  }

  updateStatus(
    id: number,
    status: EmployerApplicationStatus
  ): Observable<Application> {

    const request: ApplicationStatusRequest = { status };

    return this.api.updateApplicationStatus(
      {
        id,
        applicationStatusRequest: request
      },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toApplication(response))
    );

  }

  private toApplication(
    response: ApplicationResponse
  ): Application {

    if (
      response.id == null ||
      response.workerId == null ||
      response.jobOfferId == null ||
      response.applicationDate == null ||
      !this.isValidStatus(response.status)
    ) {
      throw new Error('La información de la postulación está incompleta.');
    }

    return {
      id: response.id,
      workerId: response.workerId,
      workerFirstName: response.workerFirstName ?? '',
      workerLastName: response.workerLastName ?? '',
      occupation: response.occupation ?? '',
      jobOfferId: response.jobOfferId,
      jobTitle: response.jobTitle ?? '',
      companyName: response.companyName ?? '',
      employmentType: response.employmentType ?? null,
      skillsSnapshot: response.skillsSnapshot ?? null,
      experienceSnapshot: response.experienceSnapshot ?? null,
      availabilitySnapshot: response.availabilitySnapshot ?? null,
      cvAvailable: response.cvAvailable ?? false,
      cvFileName: response.cvFileName ?? null,
      message: response.message ?? null,
      status: response.status,
      applicationDate: response.applicationDate
    };

  }

  private isValidStatus(
    status: string | undefined
  ): status is ApplicationStatus {

    return status === 'PENDIENTE' ||
      status === 'ACEPTADA' ||
      status === 'RECHAZADA' ||
      status === 'CANCELADA';

  }

}