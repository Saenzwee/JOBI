import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { firstValueFrom } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { EmployerProfileService } from './employer-profile.service';

import {
  EmployerProfileRequest,
  EmployerProfileUpdateRequest
} from '../models/employer-profile.model';

describe('EmployerProfileService', () => {

  let service: EmployerProfileService;
  let http: HttpTestingController;

  const path = '/api/employer-profiles';

  const profileRequest = {
    userId: 2,
    employerType: 'EMPRESA',
    companyName: 'Tech Apurimac',
    ruc: '20123456789',
    description: 'Desarrollo de software',
    address: 'Av. Principal 123',
    location: 'Abancay'
  } as EmployerProfileRequest;

  const profile = {
    id: 1,
    ...profileRequest,
    updatedAt: '2026-12-14T10:00:00'
  };

  beforeEach(() => {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(EmployerProfileService);
    http = TestBed.inject(HttpTestingController);

  });

  afterEach(() => {
    http.verify();
  });

  function expectRequest(
    method: string,
    endpoint: string
  ) {

    return http.expectOne(request =>
      request.method === method &&
      request.url.endsWith(endpoint)
    );

  }

  it('should create the service', () => {

    expect(service).toBeTruthy();

  });

  it('should find employer profile by user id', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush(profile);

    expect(await result).toEqual(profile);

  });

  it('should create an employer profile', async () => {

    const result = firstValueFrom(
      service.createProfile(profileRequest)
    );

    const request = expectRequest('POST', path);

    expect(request.request.body)
      .toEqual(profileRequest);

    request.flush(profile);

    expect(await result).toEqual(profile);

  });

  it('should update the current employer profile', async () => {

    const updateRequest = {
      employerType: profileRequest.employerType,
      companyName: 'Tech Apurimac SAC',
      ruc: '20123456789',
      description: 'Servicios tecnológicos',
      address: 'Av. Principal 456',
      location: 'Abancay'
    } as EmployerProfileUpdateRequest;

    const updatedProfile = {
      ...profile,
      ...updateRequest
    };

    const result = firstValueFrom(
      service.updateMyProfile(updateRequest)
    );

    const request = expectRequest(
      'PUT',
      `${path}/me`
    );

    expect(request.request.body)
      .toEqual(updateRequest);

    request.flush(updatedProfile);

    expect(await result).toEqual(updatedProfile);

  });

  it('should map missing optional fields to null', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush({
      id: 1,
      userId: 2,
      employerType: profileRequest.employerType
    });

    expect(await result).toEqual({
      id: 1,
      userId: 2,
      employerType: profileRequest.employerType,
      companyName: null,
      ruc: null,
      description: null,
      address: null,
      location: null,
      updatedAt: null
    });

  });

  it('should preserve null optional fields', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    const response = {
      id: 1,
      userId: 2,
      employerType: profileRequest.employerType,
      companyName: null,
      ruc: null,
      description: null,
      address: null,
      location: null,
      updatedAt: null
    };

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush(response);

    expect(await result).toEqual(response);

  });

  it.each([
    'id',
    'userId',
    'employerType'
  ])('should reject missing required field %s', async field => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del perfil del empleador está incompleta.'
      );

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush({
      ...profile,
      [field]: null
    });

    await assertion;

  });

  it('should reject incomplete creation responses', async () => {

    const result = firstValueFrom(
      service.createProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del perfil del empleador está incompleta.'
      );

    expectRequest('POST', path).flush({});

    await assertion;

  });

  it('should reject incomplete update responses', async () => {

    const result = firstValueFrom(
      service.updateMyProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del perfil del empleador está incompleta.'
      );

    expectRequest(
      'PUT',
      `${path}/me`
    ).flush({});

    await assertion;

  });

  it('should propagate profile not found errors', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(999)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 404 });

    expectRequest(
      'GET',
      `${path}/user/999`
    ).flush(
      { message: 'Perfil no encontrado' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    await assertion;

  });

  it('should propagate duplicate profile errors', async () => {

    const result = firstValueFrom(
      service.createProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 409 });

    expectRequest('POST', path).flush(
      { message: 'El perfil ya existe' },
      {
        status: 409,
        statusText: 'Conflict'
      }
    );

    await assertion;

  });

  it('should propagate invalid profile data errors', async () => {

    const result = firstValueFrom(
      service.updateMyProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 400 });

    expectRequest(
      'PUT',
      `${path}/me`
    ).flush(
      { message: 'Datos inválidos' },
      {
        status: 400,
        statusText: 'Bad Request'
      }
    );

    await assertion;

  });

  it('should propagate authentication errors', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 401 });

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush(
      {},
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

  });

  it('should propagate authorization errors', async () => {

    const result = firstValueFrom(
      service.updateMyProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 403 });

    expectRequest(
      'PUT',
      `${path}/me`
    ).flush(
      {},
      {
        status: 403,
        statusText: 'Forbidden'
      }
    );

    await assertion;

  });

  it('should propagate internal server errors', async () => {

    const result = firstValueFrom(
      service.getProfileByUserId(2)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 500 });

    expectRequest(
      'GET',
      `${path}/user/2`
    ).flush(
      {},
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    );

    await assertion;

  });

});