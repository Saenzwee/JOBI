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

import { WorkerProfileService } from './worker-profile.service';
import { WorkerProfileRequest } from '../models/worker-profile.model';

describe('WorkerProfileService', () => {

  let service: WorkerProfileService;
  let http: HttpTestingController;

  const profileRequest: WorkerProfileRequest = {
    occupation: 'Desarrollador de software',
    description: 'Estudiante de ingeniería informática',
    skills: 'Java, Angular, MySQL',
    experience: '2 años',
    practicalExperience: 'Desarrollo de aplicaciones web',
    location: 'Abancay',
    availability: 'Tiempo completo'
  };

  const profile = {
    id: 1,
    userId: 3,
    ...profileRequest,
    updatedAt: '2026-12-14T10:00:00'
  };

  const path = '/api/worker-profiles/me';

  beforeEach(() => {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(WorkerProfileService);
    http = TestBed.inject(HttpTestingController);

  });

  afterEach(() => {
    http.verify();
  });

  function expectRequest(method: string) {

    return http.expectOne(request =>
      request.method === method &&
      request.url.endsWith(path)
    );

  }

  it('should create the service', () => {

    expect(service).toBeTruthy();

  });

  it('should get the current worker profile', async () => {

    const result = firstValueFrom(
      service.getMyProfile()
    );

    expectRequest('GET').flush(profile);

    expect(await result).toEqual(profile);

  });

  it('should create a worker profile', async () => {

    const result = firstValueFrom(
      service.createProfile(profileRequest)
    );

    const request = expectRequest('POST');

    expect(request.request.body)
      .toEqual(profileRequest);

    request.flush(profile);

    expect(await result).toEqual(profile);

  });

  it('should update a worker profile', async () => {

    const updatedRequest = {
      ...profileRequest,
      occupation: 'Desarrollador Full Stack',
      location: 'Cusco'
    };

    const updatedProfile = {
      ...profile,
      ...updatedRequest
    };

    const result = firstValueFrom(
      service.updateProfile(updatedRequest)
    );

    const request = expectRequest('PUT');

    expect(request.request.body)
      .toEqual(updatedRequest);

    request.flush(updatedProfile);

    expect(await result).toEqual(updatedProfile);

  });

  it('should map missing optional fields to empty strings', async () => {

    const result = firstValueFrom(
      service.getMyProfile()
    );

    expectRequest('GET').flush({
      id: 1,
      userId: 3,
      updatedAt: '2026-12-14T10:00:00'
    });

    expect(await result).toEqual({
      id: 1,
      userId: 3,
      occupation: '',
      description: '',
      skills: '',
      experience: '',
      practicalExperience: '',
      location: '',
      availability: '',
      updatedAt: '2026-12-14T10:00:00'
    });

  });

  it('should handle null optional fields', async () => {

    const result = firstValueFrom(
      service.getMyProfile()
    );

    expectRequest('GET').flush({
      id: 1,
      userId: 3,
      occupation: null,
      description: null,
      skills: null,
      experience: null,
      practicalExperience: null,
      location: null,
      availability: null,
      updatedAt: '2026-12-14T10:00:00'
    });

    const response = await result;

    expect(response.occupation).toBe('');
    expect(response.description).toBe('');
    expect(response.skills).toBe('');
    expect(response.experience).toBe('');
    expect(response.practicalExperience).toBe('');
    expect(response.location).toBe('');
    expect(response.availability).toBe('');

  });

  it.each([
    'id',
    'userId',
    'updatedAt'
  ])('should reject missing required field %s', async field => {

    const result = firstValueFrom(
      service.getMyProfile()
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del perfil del trabajador está incompleta.'
      );

    expectRequest('GET').flush({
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
        'La información del perfil del trabajador está incompleta.'
      );

    expectRequest('POST').flush({});

    await assertion;

  });

  it('should reject incomplete update responses', async () => {

    const result = firstValueFrom(
      service.updateProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del perfil del trabajador está incompleta.'
      );

    expectRequest('PUT').flush({});

    await assertion;

  });

  it('should propagate profile not found errors', async () => {

    const result = firstValueFrom(
      service.getMyProfile()
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: 404
      });

    expectRequest('GET').flush(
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
      .rejects.toMatchObject({
        status: 409
      });

    expectRequest('POST').flush(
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
      service.updateProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: 400
      });

    expectRequest('PUT').flush(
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
      service.getMyProfile()
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: 401
      });

    expectRequest('GET').flush(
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
      service.updateProfile(profileRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: 403
      });

    expectRequest('PUT').flush(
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
      service.getMyProfile()
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: 500
      });

    expectRequest('GET').flush(
      {},
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    );

    await assertion;

  });

});