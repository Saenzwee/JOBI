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

import { UserService } from './user.service';
import { RegisterRequest } from '../models/auth.model';

describe('UserService', () => {

  let service: UserService;
  let http: HttpTestingController;

  const path = '/api/users';

  const user = {
    id: 1,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    phone: '987654321',
    active: true,
    registeredAt: '2026-12-14T10:00:00',
    roles: ['TRABAJADOR']
  };

  const registerRequest: RegisterRequest = {
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    password: 'Prueba123',
    phone: '987654321',
    accountType: 'TRABAJADOR'
  };

  beforeEach(() => {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(UserService);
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

  it('should list all users', async () => {

    const result = firstValueFrom(
      service.getUsers()
    );

    expectRequest('GET', path).flush([user]);

    expect(await result).toEqual([user]);

  });

  it('should handle an empty user list', async () => {

    const result = firstValueFrom(
      service.getUsers()
    );

    expectRequest('GET', path).flush([]);

    expect(await result).toEqual([]);

  });

  it('should map multiple users', async () => {

    const employer = {
      ...user,
      id: 2,
      firstName: 'Ana',
      email: 'ana@example.com',
      roles: ['EMPLEADOR']
    };

    const result = firstValueFrom(
      service.getUsers()
    );

    expectRequest('GET', path).flush([
      user,
      employer
    ]);

    expect(await result).toEqual([
      user,
      employer
    ]);

  });

  it('should find a user by id', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush(user);

    expect(await result).toEqual(user);

  });

  it('should create a worker user', async () => {

    const result = firstValueFrom(
      service.createUser(registerRequest)
    );

    const request = expectRequest(
      'POST',
      path
    );

    expect(request.request.body)
      .toEqual(registerRequest);

    request.flush(user);

    expect(await result).toEqual(user);

  });

  it('should create an employer user', async () => {

    const employerRequest: RegisterRequest = {
      ...registerRequest,
      accountType: 'EMPLEADOR'
    };

    const employer = {
      ...user,
      roles: ['EMPLEADOR']
    };

    const result = firstValueFrom(
      service.createUser(employerRequest)
    );

    const request = expectRequest(
      'POST',
      path
    );

    expect(request.request.body)
      .toEqual(employerRequest);

    request.flush(employer);

    expect(await result).toEqual(employer);

  });

  it('should map missing phone to null', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    const { phone, ...response } = user;

    expectRequest(
      'GET',
      `${path}/1`
    ).flush(response);

    expect((await result).phone).toBeNull();

  });

  it('should preserve null phone', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      phone: null
    });

    expect((await result).phone).toBeNull();

  });

  it('should preserve inactive user status', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      active: false
    });

    expect((await result).active).toBe(false);

  });

  it.each([
    'TRABAJADOR',
    'EMPLEADOR',
    'ADMIN'
  ])('should preserve valid role %s', async role => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      roles: [role]
    });

    expect((await result).roles).toEqual([role]);

  });

  it('should filter unsupported roles', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      roles: [
        'TRABAJADOR',
        'DESCONOCIDO',
        'EMPLEADOR',
        'ADMIN',
        'INVALIDO'
      ]
    });

    expect((await result).roles).toEqual([
      'TRABAJADOR',
      'EMPLEADOR',
      'ADMIN'
    ]);

  });

  it('should handle an empty role list', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      roles: []
    });

    expect((await result).roles).toEqual([]);

  });

  it('should remove all unsupported roles', async () => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      roles: ['INVALIDO', 'DESCONOCIDO']
    });

    expect((await result).roles).toEqual([]);

  });

  it.each([
    'id',
    'firstName',
    'lastName',
    'email',
    'active',
    'registeredAt',
    'roles'
  ])('should reject missing required field %s', async field => {

    const result = firstValueFrom(
      service.getUserById(1)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del usuario está incompleta.'
      );

    expectRequest(
      'GET',
      `${path}/1`
    ).flush({
      ...user,
      [field]: null
    });

    await assertion;

  });

  it('should reject incomplete users in a list', async () => {

    const result = firstValueFrom(
      service.getUsers()
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del usuario está incompleta.'
      );

    expectRequest('GET', path).flush([
      user,
      { id: 2 }
    ]);

    await assertion;

  });

  it('should reject incomplete registration responses', async () => {

    const result = firstValueFrom(
      service.createUser(registerRequest)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del usuario está incompleta.'
      );

    expectRequest('POST', path).flush({});

    await assertion;

  });

  it('should propagate user not found errors', async () => {

    const result = firstValueFrom(
      service.getUserById(999)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 404 });

    expectRequest(
      'GET',
      `${path}/999`
    ).flush(
      { message: 'Usuario no encontrado' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    await assertion;

  });

  it('should propagate duplicate email errors', async () => {

    const result = firstValueFrom(
      service.createUser(registerRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 409 });

    expectRequest('POST', path).flush(
      { message: 'El correo ya existe' },
      {
        status: 409,
        statusText: 'Conflict'
      }
    );

    await assertion;

  });

  it('should propagate invalid registration data errors', async () => {

    const result = firstValueFrom(
      service.createUser(registerRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 400 });

    expectRequest('POST', path).flush(
      { message: 'Datos inválidos' },
      {
        status: 400,
        statusText: 'Bad Request'
      }
    );

    await assertion;

  });

  it.each([
    { status: 401, statusText: 'Unauthorized' },
    { status: 403, statusText: 'Forbidden' },
    { status: 500, statusText: 'Internal Server Error' }
  ])('should propagate HTTP $status errors', async error => {

    const result = firstValueFrom(
      service.getUsers()
    );

    const assertion = expect(result)
      .rejects.toMatchObject({
        status: error.status
      });

    expectRequest('GET', path).flush(
      {},
      error
    );

    await assertion;

  });

});