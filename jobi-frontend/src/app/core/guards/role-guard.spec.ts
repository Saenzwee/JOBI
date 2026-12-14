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
import { Role } from '../models/auth.model';
import { roleGuard } from './role-guard';

describe('roleGuard', () => {

  let router: Router;

  const authService = {
    isAuthenticated: vi.fn(),
    hasRole: vi.fn()
  };

  beforeEach(() => {

    vi.resetAllMocks();

    authService.isAuthenticated.mockReturnValue(true);
    authService.hasRole.mockReturnValue(false);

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

  function executeGuard(
    routeRoles: (Role[] | undefined)[],
    url = '/worker/dashboard'
  ) {

    const pathFromRoot = routeRoles.map(roles => ({
      data: roles === undefined ? {} : { roles }
    }));

    const route = {
      pathFromRoot
    } as ActivatedRouteSnapshot;

    const state = {
      url
    } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(
      () => roleGuard(route, state)
    );

  }

  function expectHomeRedirect(result: unknown): void {

    expect(result).toBeInstanceOf(UrlTree);

    expect(
      router.serializeUrl(result as UrlTree)
    ).toBe('/');

  }

  it('should redirect unauthenticated users to login', () => {

    authService.isAuthenticated.mockReturnValue(false);

    const result = executeGuard([
      ['TRABAJADOR']
    ]);

    expect(result).toBeInstanceOf(UrlTree);

    expect(
      router.serializeUrl(result as UrlTree)
    ).toBe('/login?returnUrl=%2Fworker%2Fdashboard');

    expect(authService.hasRole).not.toHaveBeenCalled();

  });

  it('should preserve the requested URL', () => {

    authService.isAuthenticated.mockReturnValue(false);

    const url = '/employer/offers?status=ACTIVA';

    const result = executeGuard(
      [['EMPLEADOR']],
      url
    ) as UrlTree;

    expect(result.queryParams['returnUrl']).toBe(url);

  });

  it('should allow a worker with the required role', () => {

    authService.hasRole.mockImplementation(
      role => role === 'TRABAJADOR'
    );

    expect(
      executeGuard([['TRABAJADOR']])
    ).toBe(true);

  });

  it('should allow an employer with the required role', () => {

    authService.hasRole.mockImplementation(
      role => role === 'EMPLEADOR'
    );

    expect(
      executeGuard([['EMPLEADOR']])
    ).toBe(true);

  });

  it('should allow an administrator with the required role', () => {

    authService.hasRole.mockImplementation(
      role => role === 'ADMIN'
    );

    expect(
      executeGuard([['ADMIN']])
    ).toBe(true);

  });

  it('should deny access without the required role', () => {

    authService.hasRole.mockReturnValue(false);

    const result = executeGuard([['ADMIN']]);

    expectHomeRedirect(result);

  });

  it('should deny worker access to employer routes', () => {

    authService.hasRole.mockImplementation(
      role => role === 'TRABAJADOR'
    );

    const result = executeGuard([['EMPLEADOR']]);

    expectHomeRedirect(result);

  });

  it('should deny employer access to administrator routes', () => {

    authService.hasRole.mockImplementation(
      role => role === 'EMPLEADOR'
    );

    const result = executeGuard([['ADMIN']]);

    expectHomeRedirect(result);

  });

  it('should redirect when no roles are configured', () => {

    const result = executeGuard([undefined]);

    expectHomeRedirect(result);

    expect(authService.hasRole).not.toHaveBeenCalled();

  });

  it('should redirect when configured roles are empty', () => {

    const result = executeGuard([[]]);

    expectHomeRedirect(result);

  });

  it('should redirect when the route path is empty', () => {

    const result = executeGuard([]);

    expectHomeRedirect(result);

  });

  it('should inherit roles from a parent route', () => {

    authService.hasRole.mockImplementation(
      role => role === 'TRABAJADOR'
    );

    const result = executeGuard([
      undefined,
      ['TRABAJADOR'],
      undefined
    ]);

    expect(result).toBe(true);

  });

  it('should inherit parent roles when child roles are empty', () => {

    authService.hasRole.mockImplementation(
      role => role === 'EMPLEADOR'
    );

    const result = executeGuard([
      ['EMPLEADOR'],
      []
    ]);

    expect(result).toBe(true);

  });

  it('should prioritize roles from the current route', () => {

    authService.hasRole.mockImplementation(
      role => role === 'TRABAJADOR'
    );

    const result = executeGuard([
      ['TRABAJADOR'],
      ['ADMIN']
    ]);

    expectHomeRedirect(result);

    expect(authService.hasRole)
      .toHaveBeenCalledWith('ADMIN');

    expect(authService.hasRole)
      .not.toHaveBeenCalledWith('TRABAJADOR');

  });

  it('should allow access when one configured role matches', () => {

    authService.hasRole.mockImplementation(
      role => role === 'EMPLEADOR'
    );

    const result = executeGuard([
      ['TRABAJADOR', 'EMPLEADOR', 'ADMIN']
    ]);

    expect(result).toBe(true);

    expect(authService.hasRole)
      .toHaveBeenCalledWith('TRABAJADOR');

    expect(authService.hasRole)
      .toHaveBeenCalledWith('EMPLEADOR');

  });

  it('should deny access when none of the roles match', () => {

    authService.hasRole.mockReturnValue(false);

    const result = executeGuard([
      ['TRABAJADOR', 'EMPLEADOR', 'ADMIN']
    ]);

    expectHomeRedirect(result);

    expect(authService.hasRole)
      .toHaveBeenCalledTimes(3);

  });

  it('should use the nearest parent with configured roles', () => {

    authService.hasRole.mockImplementation(
      role => role === 'EMPLEADOR'
    );

    const result = executeGuard([
      ['ADMIN'],
      ['EMPLEADOR'],
      undefined
    ]);

    expect(result).toBe(true);

    expect(authService.hasRole)
      .not.toHaveBeenCalledWith('ADMIN');

  });

  it('should stop checking roles after finding a match', () => {

    authService.hasRole.mockReturnValue(true);

    const result = executeGuard([
      ['TRABAJADOR', 'EMPLEADOR', 'ADMIN']
    ]);

    expect(result).toBe(true);

    expect(authService.hasRole)
      .toHaveBeenCalledTimes(1);

  });

});