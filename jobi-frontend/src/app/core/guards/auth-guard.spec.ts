import { TestBed } from '@angular/core/testing';

import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
  UrlTree,
  provideRouter
} from '@angular/router';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from '../services/auth.service';
import { authGuard } from './auth-guard';

describe('authGuard', () => {

  let router: Router;

  const authService = {
    isAuthenticated: vi.fn()
  };

  beforeEach(() => {

    vi.resetAllMocks();

    authService.isAuthenticated.mockReturnValue(false);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService
        }
      ]
    });

    router = TestBed.inject(Router);

  });

  function executeGuard(url: string) {

    const route = new ActivatedRouteSnapshot();

    const state = {
      url
    } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(
      () => authGuard(route, state)
    );

  }

  it('should allow authenticated users', () => {

    authService.isAuthenticated.mockReturnValue(true);

    const result = executeGuard('/worker/dashboard');

    expect(result).toBe(true);

  });

  it('should redirect unauthenticated users to login', () => {

    const result = executeGuard('/worker/dashboard');

    expect(result).toBeInstanceOf(UrlTree);

    expect(
      (result as UrlTree).root.children['primary']
        .segments[0].path
    ).toBe('login');

  });

  it('should preserve the requested URL', () => {

    const result = executeGuard('/worker/profile') as UrlTree;

    expect(result.queryParams['returnUrl'])
      .toBe('/worker/profile');

  });

  it('should preserve URL query parameters', () => {

    const url = '/worker/job-search?keyword=java';

    const result = executeGuard(url) as UrlTree;

    expect(result.queryParams['returnUrl']).toBe(url);

  });

  it('should preserve URL fragments', () => {

    const url = '/worker/profile#experience';

    const result = executeGuard(url) as UrlTree;

    expect(result.queryParams['returnUrl']).toBe(url);

  });

  it('should redirect unauthenticated employers', () => {

    const result = executeGuard(
      '/employer/dashboard'
    ) as UrlTree;

    expect(router.serializeUrl(result)).toBe(
      '/login?returnUrl=%2Femployer%2Fdashboard'
    );

  });

  it('should redirect unauthenticated administrators', () => {

    const result = executeGuard(
      '/admin/dashboard'
    ) as UrlTree;

    expect(result.queryParams['returnUrl'])
      .toBe('/admin/dashboard');

  });

  it('should verify authentication on every execution', () => {

    authService.isAuthenticated.mockReturnValue(true);

    expect(executeGuard('/worker/dashboard'))
      .toBe(true);

    authService.isAuthenticated.mockReturnValue(false);

    expect(executeGuard('/worker/dashboard'))
      .toBeInstanceOf(UrlTree);

    expect(authService.isAuthenticated)
      .toHaveBeenCalledTimes(2);

  });

});