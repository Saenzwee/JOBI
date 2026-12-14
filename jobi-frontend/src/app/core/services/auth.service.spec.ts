import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from './auth.service';

import {
  AuthenticationApiService
} from '../api/generated/api/authentication.service';

import {
  UsersApiService
} from '../api/generated/api/users.service';

import {
  LoginRequest,
  LoginResponse,
  RegisterRequest
} from '../models/auth.model';

describe('AuthService', () => {

  let service: AuthService;

  const sessionKey = 'jobi_session';

  const authApi = {
    login: vi.fn(),
    register: vi.fn()
  };

  const usersApi = {
    getCurrentUser: vi.fn()
  };

  const loginRequest: LoginRequest = {
    email: 'carlos@example.com',
    password: 'Prueba123'
  };

  const loginResponse: LoginResponse = {
    token: 'test-jwt-token',
    tokenType: 'Bearer',
    userId: 1,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    roles: ['TRABAJADOR']
  };

  const registerRequest: RegisterRequest = {
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    password: 'Prueba123',
    phone: '999999999',
    accountType: 'TRABAJADOR'
  };

  const userResponse = {
    id: 1,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    phone: '999999999',
    active: true,
    registeredAt: '2026-12-14T10:00:00',
    roles: ['TRABAJADOR']
  };

  beforeEach(() => {

    sessionStorage.removeItem(sessionKey);

    vi.resetAllMocks();

    authApi.login.mockReturnValue(
      of(loginResponse)
    );

    authApi.register.mockReturnValue(
      of(userResponse)
    );

    usersApi.getCurrentUser.mockReturnValue(
      of(userResponse)
    );

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: AuthenticationApiService,
          useValue: authApi
        },
        {
          provide: UsersApiService,
          useValue: usersApi
        }
      ]
    });

  });

  afterEach(() => {
    sessionStorage.removeItem(sessionKey);
  });

  function initializeService(): AuthService {
    return TestBed.inject(AuthService);
  }

  it('should create the service', () => {
    service = initializeService();

    expect(service).toBeTruthy();
  });

  it('should start without an authenticated session', () => {
    service = initializeService();

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.roles()).toEqual([]);
    expect(service.getToken()).toBeNull();
  });

  it('should login successfully', async () => {
    service = initializeService();

    const result = await firstValueFrom(
      service.login(loginRequest)
    );

    expect(authApi.login).toHaveBeenCalledWith({
      loginRequest
    });

    expect(result).toEqual(loginResponse);
  });

  it('should save the authenticated session', async () => {
    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    const storedSession = sessionStorage.getItem(
      sessionKey
    );

    expect(storedSession).not.toBeNull();

    expect(JSON.parse(storedSession!))
      .toEqual(loginResponse);
  });

  it('should update authentication signals after login', async () => {
    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    expect(service.currentUser())
      .toEqual(loginResponse);

    expect(service.isAuthenticated()).toBe(true);

    expect(service.roles())
      .toEqual(['TRABAJADOR']);

    expect(service.getToken())
      .toBe('test-jwt-token');
  });

  it('should restore a stored session', () => {

    sessionStorage.setItem(
      sessionKey,
      JSON.stringify(loginResponse)
    );

    service = initializeService();

    expect(service.currentUser())
      .toEqual(loginResponse);

    expect(service.isAuthenticated()).toBe(true);

    expect(service.getToken())
      .toBe('test-jwt-token');
  });

  it('should remove malformed stored sessions', () => {

    sessionStorage.setItem(
      sessionKey,
      '{invalid-json'
    );

    service = initializeService();

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);

    expect(sessionStorage.getItem(sessionKey))
      .toBeNull();
  });

  it('should handle an empty stored session', () => {

    sessionStorage.setItem(sessionKey, '');

    service = initializeService();

    expect(service.currentUser()).toBeNull();
    expect(service.getToken()).toBeNull();
  });

  it('should identify an assigned role', async () => {

    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    expect(service.hasRole('TRABAJADOR'))
      .toBe(true);
  });

  it('should reject roles not assigned to the user', async () => {

    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    expect(service.hasRole('ADMIN'))
      .toBe(false);

    expect(service.hasRole('EMPLEADOR'))
      .toBe(false);
  });

  it('should reject role checks without authentication', () => {

    service = initializeService();

    expect(service.hasRole('TRABAJADOR'))
      .toBe(false);
  });

  it('should filter unsupported roles', async () => {

    authApi.login.mockReturnValue(of({
      ...loginResponse,
      roles: [
        'TRABAJADOR',
        'EMPLEADOR',
        'ADMIN',
        'INVALIDO'
      ]
    }));

    service = initializeService();

    const result = await firstValueFrom(
      service.login(loginRequest)
    );

    expect(result.roles).toEqual([
      'TRABAJADOR',
      'EMPLEADOR',
      'ADMIN'
    ]);

    expect(service.hasRole('ADMIN')).toBe(true);
    expect(service.hasRole('EMPLEADOR')).toBe(true);
  });

  it('should handle a response without assigned roles', async () => {

    authApi.login.mockReturnValue(of({
      ...loginResponse,
      roles: []
    }));

    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    expect(service.roles()).toEqual([]);
  });

  it('should logout and clear the session', async () => {

    service = initializeService();

    await firstValueFrom(
      service.login(loginRequest)
    );

    service.logout();

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(service.roles()).toEqual([]);

    expect(sessionStorage.getItem(sessionKey))
      .toBeNull();
  });

  it('should allow logout without an active session', () => {

    service = initializeService();

    service.logout();

    expect(service.isAuthenticated()).toBe(false);

    expect(sessionStorage.getItem(sessionKey))
      .toBeNull();
  });

  const requiredLoginFields = [
    'token',
    'tokenType',
    'userId',
    'firstName',
    'lastName',
    'email',
    'roles'
  ] as const;

  requiredLoginFields.forEach(field => {

    it(`should reject login response without ${field}`, async () => {

      authApi.login.mockReturnValue(of({
        ...loginResponse,
        [field]: undefined
      }));

      service = initializeService();

      await expect(
        firstValueFrom(service.login(loginRequest))
      ).rejects.toThrow(
        'La respuesta de autenticación está incompleta.'
      );

      expect(service.isAuthenticated()).toBe(false);

      expect(sessionStorage.getItem(sessionKey))
        .toBeNull();
    });

  });

  const nonEmptyLoginFields = [
    'token',
    'tokenType',
    'email'
  ] as const;

  nonEmptyLoginFields.forEach(field => {

    it(`should reject empty login field ${field}`, async () => {

      authApi.login.mockReturnValue(of({
        ...loginResponse,
        [field]: ''
      }));

      service = initializeService();

      await expect(
        firstValueFrom(service.login(loginRequest))
      ).rejects.toThrow(
        'La respuesta de autenticación está incompleta.'
      );
    });

  });

  it('should propagate invalid credentials errors', async () => {

    const error = {
      status: 401,
      message: 'Credenciales incorrectas'
    };

    authApi.login.mockReturnValue(
      throwError(() => error)
    );

    service = initializeService();

    await expect(
      firstValueFrom(service.login(loginRequest))
    ).rejects.toEqual(error);

    expect(service.isAuthenticated()).toBe(false);
  });

  it('should register a worker successfully', async () => {

    service = initializeService();

    const result = await firstValueFrom(
      service.register(registerRequest)
    );

    expect(authApi.register).toHaveBeenCalledWith({
      userRequest: registerRequest
    });

    expect(result).toEqual(userResponse);
  });

  it('should register an employer successfully', async () => {

    const employerRequest: RegisterRequest = {
      ...registerRequest,
      accountType: 'EMPLEADOR'
    };

    authApi.register.mockReturnValue(of({
      ...userResponse,
      roles: ['EMPLEADOR']
    }));

    service = initializeService();

    const result = await firstValueFrom(
      service.register(employerRequest)
    );

    expect(authApi.register).toHaveBeenCalledWith({
      userRequest: employerRequest
    });

    expect(result.roles).toEqual(['EMPLEADOR']);
  });

  it('should not authenticate automatically after registration', async () => {

    service = initializeService();

    await firstValueFrom(
      service.register(registerRequest)
    );

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('should propagate duplicate email errors', async () => {

    const error = {
      status: 409,
      message: 'El correo ya está registrado'
    };

    authApi.register.mockReturnValue(
      throwError(() => error)
    );

    service = initializeService();

    await expect(
      firstValueFrom(service.register(registerRequest))
    ).rejects.toEqual(error);
  });

  it('should get the current user information', async () => {

    service = initializeService();

    const result = await firstValueFrom(
      service.getCurrentUser()
    );

    expect(usersApi.getCurrentUser)
      .toHaveBeenCalledTimes(1);

    expect(result).toEqual(userResponse);
  });

  it('should map missing phone to null', async () => {

    usersApi.getCurrentUser.mockReturnValue(of({
      ...userResponse,
      phone: undefined
    }));

    service = initializeService();

    const result = await firstValueFrom(
      service.getCurrentUser()
    );

    expect(result.phone).toBeNull();
  });

  it('should preserve inactive user status', async () => {

    usersApi.getCurrentUser.mockReturnValue(of({
      ...userResponse,
      active: false
    }));

    service = initializeService();

    const result = await firstValueFrom(
      service.getCurrentUser()
    );

    expect(result.active).toBe(false);
  });

  it('should filter unsupported user roles', async () => {

    usersApi.getCurrentUser.mockReturnValue(of({
      ...userResponse,
      roles: ['ADMIN', 'INVALIDO']
    }));

    service = initializeService();

    const result = await firstValueFrom(
      service.getCurrentUser()
    );

    expect(result.roles).toEqual(['ADMIN']);
  });

  const requiredUserFields = [
    'id',
    'firstName',
    'lastName',
    'email',
    'active',
    'registeredAt',
    'roles'
  ] as const;

  requiredUserFields.forEach(field => {

    it(`should reject user response without ${field}`, async () => {

      usersApi.getCurrentUser.mockReturnValue(of({
        ...userResponse,
        [field]: undefined
      }));

      service = initializeService();

      await expect(
        firstValueFrom(service.getCurrentUser())
      ).rejects.toThrow(
        'La información del usuario está incompleta.'
      );
    });

  });

  it('should reject an incomplete registration response', async () => {

    authApi.register.mockReturnValue(of({}));

    service = initializeService();

    await expect(
      firstValueFrom(service.register(registerRequest))
    ).rejects.toThrow(
      'La información del usuario está incompleta.'
    );
  });

  it('should propagate current user authorization errors', async () => {

    const error = {
      status: 401,
      message: 'No autorizado'
    };

    usersApi.getCurrentUser.mockReturnValue(
      throwError(() => error)
    );

    service = initializeService();

    await expect(
      firstValueFrom(service.getCurrentUser())
    ).rejects.toEqual(error);
  });

});