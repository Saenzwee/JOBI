import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { EmployerProfilesApiService } from '../api/generated/api/employerProfiles.service';

import { EmployerProfileResponse } from '../api/generated/model/employerProfileResponse';

import {
  EmployerProfile,
  EmployerProfileRequest,
  EmployerProfileUpdateRequest
} from '../models/employer-profile.model';

@Injectable({
  providedIn: 'root'
})
export class EmployerProfileService {

  private readonly api = inject(EmployerProfilesApiService);

  getProfileByUserId(
    userId: number
  ): Observable<EmployerProfile> {

    return this.api.findEmployerProfileByUserId({
      userId
    }).pipe(
      map(response => this.toEmployerProfile(response))
    );

  }

  createProfile(
    request: EmployerProfileRequest
  ): Observable<EmployerProfile> {

    return this.api.createEmployerProfile({
      employerProfileRequest: request
    }).pipe(
      map(response => this.toEmployerProfile(response))
    );

  }

  updateMyProfile(
    request: EmployerProfileUpdateRequest
  ): Observable<EmployerProfile> {

    return this.api.updateMyEmployerProfile({
      employerProfileRequest: request
    }).pipe(
      map(response => this.toEmployerProfile(response))
    );

  }

  private toEmployerProfile(
    response: EmployerProfileResponse
  ): EmployerProfile {

    if (
      response.id == null ||
      response.userId == null ||
      response.employerType == null
    ) {
      throw new Error('La información del perfil del empleador está incompleta.');
    }

    return {
      id: response.id,
      userId: response.userId,
      employerType: response.employerType,
      companyName: response.companyName ?? null,
      ruc: response.ruc ?? null,
      description: response.description ?? null,
      address: response.address ?? null,
      location: response.location ?? null,
      updatedAt: response.updatedAt ?? null
    };

  }

}