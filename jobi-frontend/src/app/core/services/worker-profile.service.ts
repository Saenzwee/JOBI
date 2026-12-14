import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { WorkerProfilesApiService } from '../api/generated/api/workerProfiles.service';

import { WorkerProfileResponse } from '../api/generated/model/workerProfileResponse';

import {
  WorkerProfile,
  WorkerProfileRequest
} from '../models/worker-profile.model';

@Injectable({
  providedIn: 'root'
})
export class WorkerProfileService {

  private readonly api = inject(WorkerProfilesApiService);

  getMyProfile(): Observable<WorkerProfile> {

    return this.api.getMyWorkerProfile().pipe(
      map(response => this.toWorkerProfile(response))
    );

  }

  createProfile(
    request: WorkerProfileRequest
  ): Observable<WorkerProfile> {

    return this.api.createMyWorkerProfile({
      workerProfileRequest: request
    }).pipe(
      map(response => this.toWorkerProfile(response))
    );

  }

  updateProfile(
    request: WorkerProfileRequest
  ): Observable<WorkerProfile> {

    return this.api.updateMyWorkerProfile({
      workerProfileRequest: request
    }).pipe(
      map(response => this.toWorkerProfile(response))
    );

  }

  private toWorkerProfile(
    response: WorkerProfileResponse
  ): WorkerProfile {

    if (
      response.id == null ||
      response.userId == null ||
      response.updatedAt == null
    ) {
      throw new Error('La información del perfil del trabajador está incompleta.');
    }

    return {
      id: response.id,
      userId: response.userId,
      occupation: response.occupation ?? '',
      description: response.description ?? '',
      skills: response.skills ?? '',
      experience: response.experience ?? '',
      practicalExperience: response.practicalExperience ?? '',
      location: response.location ?? '',
      availability: response.availability ?? '',
      updatedAt: response.updatedAt
    };

  }

}