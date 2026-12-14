import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { EmployerLayout } from './employer-layout';
import { AuthService } from '../../core/services/auth.service';

describe('EmployerLayout', () => {

  let component: EmployerLayout;

  const user = {
    userId: 2,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    roles: ['EMPLEADOR']
  };

  const currentUser = signal<typeof user | null>(user);

  const authService = {
    currentUser,
    logout: vi.fn()
  };

  let navigateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {

    vi.resetAllMocks();

    currentUser.set(user);

    TestBed.configureTestingModule({
      imports: [EmployerLayout],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService
        }
      ]
    });

    const router = TestBed.inject(Router);

    navigateSpy = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    const fixture = TestBed.createComponent(
      EmployerLayout
    );

    component = fixture.componentInstance;

  });

  // ==========================================
  // INICIALIZACION
  // ==========================================

  it('should create the component', () => {

    expect(component).toBeTruthy();

  });

  it('should initialize the sidebar expanded', () => {

    expect(component.sidebarCollapsed()).toBe(false);

  });

  it('should initialize the mobile menu closed', () => {

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should initialize the user menu closed', () => {

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should initialize the logout confirmation closed', () => {

    expect(component.logoutConfirmationOpen())
      .toBe(false);

  });

  it('should expose the authentication service', () => {

    expect(component.authService).toBe(authService);

  });

  // ==========================================
  // INFORMACION DEL USUARIO
  // ==========================================

  it('should expose the authenticated user', () => {

    expect(component.user()).toEqual(user);

  });

  it('should return the full user name', () => {

    expect(component.fullName())
      .toBe('Carlos Quispe');

  });

  it('should return a default name without a user', () => {

    currentUser.set(null);

    expect(component.fullName())
      .toBe('Empleador');

  });

  it('should update the full name when the user changes', () => {

    expect(component.fullName())
      .toBe('Carlos Quispe');

    currentUser.set({
      ...user,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    expect(component.fullName())
      .toBe('Ana Huaman');

  });

  it('should return the default name after session removal', () => {

    expect(component.fullName())
      .toBe('Carlos Quispe');

    currentUser.set(null);

    expect(component.fullName())
      .toBe('Empleador');

  });

  // ==========================================
  // INICIALES DEL USUARIO
  // ==========================================

  it('should generate user initials', () => {

    expect(component.initials()).toBe('CQ');

  });

  it('should return default initials without a user', () => {

    currentUser.set(null);

    expect(component.initials()).toBe('E');

  });

  it.each([
    ['Carlos', 'Quispe', 'CQ'],
    ['ana', 'huaman', 'AH'],
    ['José', 'Pérez', 'JP'],
    ['Ángel', 'Ñahui', 'ÁÑ'],
    ['Carlos Alberto', 'Quispe', 'CQ'],
    ['Ana', '', 'A'],
    ['', 'Huaman', 'H'],
    ['', '', '']
  ])(
    'should generate initials for %s %s',
    (firstName, lastName, expected) => {

      currentUser.set({
        ...user,
        firstName,
        lastName
      });

      expect(component.initials()).toBe(expected);

    }
  );

  it('should update initials when the user changes', () => {

    expect(component.initials()).toBe('CQ');

    currentUser.set({
      ...user,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    expect(component.initials()).toBe('AH');

  });

  it('should restore default initials after logout', () => {

    expect(component.initials()).toBe('CQ');

    currentUser.set(null);

    expect(component.initials()).toBe('E');

  });

  // ==========================================
  // MENU EMPRESARIAL
  // ==========================================

  it('should expose five employer menu items', () => {

    expect(component.menuItems).toHaveLength(5);

  });

  it.each([
    {
      index: 0,
      name: 'Panel principal',
      icon: 'dashboard',
      route: '/employer/dashboard'
    },
    {
      index: 1,
      name: 'Perfil empresarial',
      icon: 'company',
      route: '/employer/profile'
    },
    {
      index: 2,
      name: 'Mis ofertas laborales',
      icon: 'jobOffers',
      route: '/employer/job-offers'
    },
    {
      index: 3,
      name: 'Postulantes recibidos',
      icon: 'applications',
      route: '/employer/applications'
    },
    {
      index: 4,
      name: 'Mis contratos',
      icon: 'contracts',
      route: '/employer/contracts'
    }
  ])(
    'should expose the menu item $name',
    ({ index, name, icon, route }) => {

      expect(component.menuItems[index]).toEqual({
        name,
        icon,
        route
      });

    }
  );

  it('should expose unique menu routes', () => {

    const routes = component.menuItems
      .map(item => item.route);

    expect(new Set(routes).size)
      .toBe(routes.length);

  });

  it('should expose only employer menu routes', () => {

    expect(
      component.menuItems.every(
        item => item.route.startsWith('/employer/')
      )
    ).toBe(true);

  });

  // ==========================================
  // CONTROL DEL SIDEBAR
  // ==========================================

  it('should collapse the sidebar', () => {

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(true);

  });

  it('should expand the collapsed sidebar', () => {

    component.sidebarCollapsed.set(true);

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(false);

  });

  it('should toggle the sidebar repeatedly', () => {

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(true);

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(false);

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(true);

  });

  it('should preserve other menus when toggling the sidebar', () => {

    component.mobileMenuOpen.set(true);
    component.userMenuOpen.set(true);

    component.toggleSidebar();

    expect(component.mobileMenuOpen()).toBe(true);
    expect(component.userMenuOpen()).toBe(true);

  });

  // ==========================================
  // MENU MOVIL
  // ==========================================

  it('should open the mobile menu', () => {

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(true);

  });

  it('should close the mobile menu by toggling', () => {

    component.mobileMenuOpen.set(true);

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should toggle the mobile menu repeatedly', () => {

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(true);

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should close an open mobile menu', () => {

    component.mobileMenuOpen.set(true);

    component.closeMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should keep an already closed mobile menu closed', () => {

    component.closeMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  // ==========================================
  // MENU DEL USUARIO
  // ==========================================

  it('should open the user menu', () => {

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should close the user menu by toggling', () => {

    component.userMenuOpen.set(true);

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should toggle the user menu repeatedly', () => {

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(true);

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should close an open user menu', () => {

    component.userMenuOpen.set(true);

    component.closeUserMenu();

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should keep an already closed user menu closed', () => {

    component.closeUserMenu();

    expect(component.userMenuOpen()).toBe(false);

  });

  // ==========================================
  // CIERRE DE MENUS
  // ==========================================

  it('should close both menus', () => {

    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);

    component.closeMenus();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should close only the open user menu', () => {

    component.userMenuOpen.set(true);

    component.closeMenus();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should close only the open mobile menu', () => {

    component.mobileMenuOpen.set(true);

    component.closeMenus();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should keep both menus closed', () => {

    component.closeMenus();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should preserve the sidebar state when closing menus', () => {

    component.sidebarCollapsed.set(true);

    component.closeMenus();

    expect(component.sidebarCollapsed()).toBe(true);

  });

  it('should preserve logout confirmation when closing menus', () => {

    component.logoutConfirmationOpen.set(true);

    component.closeMenus();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

  });

  // ==========================================
  // EVENTOS DEL DOCUMENTO
  // ==========================================

  it('should close the user menu when clicking outside', () => {

    component.userMenuOpen.set(true);

    const element = document.createElement('div');

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: element
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should keep the user menu open when clicking its container', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: container
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should keep the user menu open when clicking a child element', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const button = document.createElement('button');

    container.appendChild(button);

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: button
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should keep the user menu open when clicking a nested element', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const button = document.createElement('button');
    const span = document.createElement('span');

    button.appendChild(span);
    container.appendChild(button);

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: span
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should ignore events without a target', () => {

    component.userMenuOpen.set(true);

    const event = new MouseEvent('click');

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should ignore document targets', () => {

    component.userMenuOpen.set(true);

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: document
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should ignore text node targets', () => {

    component.userMenuOpen.set(true);

    const textNode = document.createTextNode('JOBI');

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: textNode
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(true);

  });

  it('should preserve the mobile menu when clicking outside', () => {

    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: document.createElement('div')
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(true);

  });

  it('should keep the user menu closed after an outside click', () => {

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: document.createElement('div')
    });

    component.handleOutsideClick(event);

    expect(component.userMenuOpen()).toBe(false);

  });

  // ==========================================
  // NAVEGACION
  // ==========================================

  it('should navigate to the home page', () => {

    component.goHome();

    expect(navigateSpy)
      .toHaveBeenCalledWith(['/']);

    expect(navigateSpy)
      .toHaveBeenCalledTimes(1);

  });

  it('should navigate to the employer profile', () => {

    component.goToMyProfile();

    expect(navigateSpy)
      .toHaveBeenCalledWith(['/employer/profile']);

  });

  it('should close the user menu before navigating to the profile', () => {

    component.userMenuOpen.set(true);

    component.goToMyProfile();

    expect(component.userMenuOpen()).toBe(false);

    expect(navigateSpy)
      .toHaveBeenCalledWith(['/employer/profile']);

  });

  it('should preserve the mobile menu when navigating to the profile', () => {

    component.mobileMenuOpen.set(true);

    component.goToMyProfile();

    expect(component.mobileMenuOpen()).toBe(true);

  });

  it('should not terminate the session when navigating home', () => {

    component.goHome();

    expect(authService.logout)
      .not.toHaveBeenCalled();

  });

  it('should not terminate the session when navigating to the profile', () => {

    component.goToMyProfile();

    expect(authService.logout)
      .not.toHaveBeenCalled();

  });

  // ==========================================
  // SOLICITUD DE CIERRE DE SESION
  // ==========================================

  it('should open the logout confirmation', () => {

    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

  });

  it('should close the user menu when requesting logout', () => {

    component.userMenuOpen.set(true);

    component.requestLogout();

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should close the mobile menu when requesting logout', () => {

    component.mobileMenuOpen.set(true);

    component.requestLogout();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should close both menus when requesting logout', () => {

    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);

    component.requestLogout();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

    expect(component.logoutConfirmationOpen())
      .toBe(true);

  });

  it('should not terminate the session before confirmation', () => {

    component.requestLogout();

    expect(authService.logout)
      .not.toHaveBeenCalled();

  });

  it('should not navigate before logout confirmation', () => {

    component.requestLogout();

    expect(navigateSpy)
      .not.toHaveBeenCalled();

  });

  // ==========================================
  // CANCELACION DEL CIERRE DE SESION
  // ==========================================

  it('should cancel logout confirmation', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);

  });

  it('should keep an already closed confirmation closed', () => {

    component.cancelLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);

  });

  it('should preserve the authenticated session after cancellation', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(authService.logout)
      .not.toHaveBeenCalled();

    expect(component.user()).toEqual(user);

  });

  it('should not navigate after cancelling logout', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(navigateSpy)
      .not.toHaveBeenCalled();

  });

  it('should allow requesting logout again after cancellation', () => {

    component.requestLogout();
    component.cancelLogout();
    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

  });

  // ==========================================
  // CIERRE DE SESION
  // ==========================================

  it('should terminate the authenticated session', () => {

    component.logout();

    expect(authService.logout)
      .toHaveBeenCalledTimes(1);

  });

  it('should close the logout confirmation after logout', () => {

    component.logoutConfirmationOpen.set(true);

    component.logout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);

  });

  it('should close the user menu after logout', () => {

    component.userMenuOpen.set(true);

    component.logout();

    expect(component.userMenuOpen()).toBe(false);

  });

  it('should close the mobile menu after logout', () => {

    component.mobileMenuOpen.set(true);

    component.logout();

    expect(component.mobileMenuOpen()).toBe(false);

  });

  it('should navigate home after logout', () => {

    component.logout();

    expect(navigateSpy)
      .toHaveBeenCalledWith(['/']);

    expect(navigateSpy)
      .toHaveBeenCalledTimes(1);

  });

  it('should preserve the sidebar state after logout', () => {

    component.sidebarCollapsed.set(true);

    component.logout();

    expect(component.sidebarCollapsed()).toBe(true);

  });

  it('should complete the entire logout confirmation flow', () => {

    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);

    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

    expect(authService.logout)
      .not.toHaveBeenCalled();

    component.logout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);

    expect(authService.logout)
      .toHaveBeenCalledTimes(1);

    expect(navigateSpy)
      .toHaveBeenCalledWith(['/']);

  });

  it('should update user information after session termination', () => {

    authService.logout.mockImplementation(() => {

      currentUser.set(null);

    });

    component.logout();

    expect(component.user()).toBeNull();

    expect(component.fullName()).toBe('Empleador');

    expect(component.initials()).toBe('E');

  });

  it('should terminate the session before navigating home', () => {

    component.logout();

    const logoutOrder =
      authService.logout.mock.invocationCallOrder[0];

    const navigationOrder =
      navigateSpy.mock.invocationCallOrder[0];

    expect(logoutOrder).toBeLessThan(navigationOrder);

  });

});