import { TestBed } from '@angular/core/testing';

import {
  HttpClient,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from '../services/auth.service';
import { API_CONFIG } from '../config/api.config';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {

  let http: HttpClient;
  let httpTesting: HttpTestingController;

  const baseUrl = API_CONFIG.baseUrl;
  const token = 'test-jwt-token';

  const authService = {
    getToken: vi.fn(),
    logout: vi.fn()
  };

  const router = {
    navigate: vi.fn()
  };

  beforeEach(() => {

    vi.resetAllMocks();

    authService.getToken.mockReturnValue(token);
    router.navigate.mockResolvedValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor])
        ),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: authService
        },
        {
          provide: Router,
          useValue: router
        }
      ]
    });

    http = TestBed.inject(HttpClient);

    httpTesting = TestBed.inject(
      HttpTestingController
    );

  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach the JWT token to JOBI API requests', async () => {

    const response = firstValueFrom(
      http.get(`${baseUrl}/users/me`)
    );

    const request = httpTesting.expectOne(
      `${baseUrl}/users/me`
    );

    expect(
      request.request.headers.get('Authorization')
    ).toBe(`Bearer ${token}`);

    request.flush({ id: 1 });

    expect(await response).toEqual({ id: 1 });

  });

  it('should attach the token to POST requests', async () => {

    const body = {
      jobOfferId: 5,
      message: 'Estoy interesado'
    };

    const response = firstValueFrom(
      http.post(`${baseUrl}/applications`, body)
    );

    const request = httpTesting.expectOne(
      `${baseUrl}/applications`
    );

    expect(request.request.method).toBe('POST');

    expect(request.request.body).toEqual(body);

    expect(
      request.request.headers.get('Authorization')
    ).toBe(`Bearer ${token}`);

    request.flush({ id: 17 });

    expect(await response).toEqual({ id: 17 });

  });

  it('should preserve existing request headers', async () => {

    const response = firstValueFrom(
      http.get(`${baseUrl}/users/me`, {
        headers: {
          'X-Test-Header': 'JOBI'
        }
      })
    );

    const request = httpTesting.expectOne(
      `${baseUrl}/users/me`
    );

    expect(
      request.request.headers.get('X-Test-Header')
    ).toBe('JOBI');

    expect(
      request.request.headers.get('Authorization')
    ).toBe(`Bearer ${token}`);

    request.flush({});

    await response;

  });

  it('should not attach a token to external requests', async () => {

    const url = 'https://example.com/resource';

    const response = firstValueFrom(
      http.get(url)
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush({});

    await response;

  });

  it('should not attach a token to similar external URLs', async () => {

    const url = `${baseUrl}-external/users`;

    const response = firstValueFrom(
      http.get(url)
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush({});

    await response;

  });

  it('should not attach a token to login requests', async () => {

    const url = `${baseUrl}/auth/login`;

    const response = firstValueFrom(
      http.post(url, {
        email: 'carlos@example.com',
        password: 'Prueba123'
      })
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush({ token: 'new-token' });

    await response;

  });

  it('should not attach a token to registration requests', async () => {

    const url = `${baseUrl}/auth/register`;

    const response = firstValueFrom(
      http.post(url, {})
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush({ id: 1 });

    await response;

  });

  it('should send requests without authorization when no token exists', async () => {

    authService.getToken.mockReturnValue(null);

    const url = `${baseUrl}/job-offers`;

    const response = firstValueFrom(
      http.get(url)
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush([]);

    expect(await response).toEqual([]);

  });

  it('should handle an empty token', async () => {

    authService.getToken.mockReturnValue('');

    const url = `${baseUrl}/job-offers`;

    const response = firstValueFrom(
      http.get(url)
    );

    const request = httpTesting.expectOne(url);

    expect(
      request.request.headers.has('Authorization')
    ).toBe(false);

    request.flush([]);

    await response;

  });

  it('should logout and redirect when the current token receives HTTP 401', async () => {

    const url = `${baseUrl}/users/me`;

    const response = firstValueFrom(
      http.get(url)
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    const request = httpTesting.expectOne(url);

    request.flush(
      { message: 'Token expirado' },
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .toHaveBeenCalledTimes(1);

    expect(router.navigate)
      .toHaveBeenCalledWith(['/login']);

  });

  it('should not logout when the session token has changed', async () => {

    const url = `${baseUrl}/users/me`;

    const response = firstValueFrom(
      http.get(url)
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    const request = httpTesting.expectOne(url);

    authService.getToken.mockReturnValue(
      'new-session-token'
    );

    request.flush(
      { message: 'Token anterior expirado' },
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(router.navigate)
      .not.toHaveBeenCalled();

  });

  it('should not logout again when the session has already ended', async () => {

    const url = `${baseUrl}/users/me`;

    const response = firstValueFrom(
      http.get(url)
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    const request = httpTesting.expectOne(url);

    authService.getToken.mockReturnValue(null);

    request.flush(
      {},
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(router.navigate)
      .not.toHaveBeenCalled();

  });

  const httpErrors = [
    { status: 400, statusText: 'Bad Request' },
    { status: 403, statusText: 'Forbidden' },
    { status: 404, statusText: 'Not Found' },
    { status: 409, statusText: 'Conflict' },
    { status: 500, statusText: 'Internal Server Error' }
  ];

  httpErrors.forEach(error => {

    it(`should propagate HTTP ${error.status} without logout`, async () => {

      const url = `${baseUrl}/users/me`;

      const response = firstValueFrom(
        http.get(url)
      );

      const assertion = expect(response)
        .rejects.toMatchObject({
          status: error.status
        });

      httpTesting.expectOne(url).flush(
        { message: error.statusText },
        error
      );

      await assertion;

      expect(authService.logout)
        .not.toHaveBeenCalled();

      expect(router.navigate)
        .not.toHaveBeenCalled();

    });

  });

  it('should not logout when login returns HTTP 401', async () => {

    const url = `${baseUrl}/auth/login`;

    const response = firstValueFrom(
      http.post(url, {})
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    httpTesting.expectOne(url).flush(
      { message: 'Credenciales incorrectas' },
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(router.navigate)
      .not.toHaveBeenCalled();

  });

  it('should not logout when an external request returns HTTP 401', async () => {

    const url = 'https://example.com/resource';

    const response = firstValueFrom(
      http.get(url)
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    httpTesting.expectOne(url).flush(
      {},
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(router.navigate)
      .not.toHaveBeenCalled();

  });

  it('should not logout when an unauthenticated request returns HTTP 401', async () => {

    authService.getToken.mockReturnValue(null);

    const url = `${baseUrl}/users/me`;

    const response = firstValueFrom(
      http.get(url)
    );

    const assertion = expect(response)
      .rejects.toMatchObject({ status: 401 });

    httpTesting.expectOne(url).flush(
      {},
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    await assertion;

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(router.navigate)
      .not.toHaveBeenCalled();

  });

});