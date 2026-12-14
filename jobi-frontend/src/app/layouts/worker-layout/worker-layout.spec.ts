import { signal } from '@angular/core';

import {
  ComponentFixture,
  TestBed
} from '@angular/core/testing';

import {
  Router,
  provideRouter
} from '@angular/router';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { WorkerLayout } from './worker-layout';

import { AuthService } from '../../core/services/auth.service';

import { LoginResponse } from '../../core/models/auth.model';

describe('WorkerLayout', () => {

  let component: WorkerLayout;
  let fixture: ComponentFixture<WorkerLayout>;
  let router: Router;

  const authenticatedUser: LoginResponse = {
    token: 'test-token',
    tokenType: 'Bearer',
    userId: 3,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@jobi.com',
    roles: ['TRABAJADOR']
  };

  const currentUser = signal<LoginResponse | null>(
    authenticatedUser
  );

  const authServiceMock = {
    currentUser: currentUser.asReadonly(),
    logout: vi.fn()
  };

  function createClickEvent(
    target: EventTarget | null
  ): MouseEvent {

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      configurable: true,
      value: target
    });

    return event;
  }

  function openMenus(): void {

    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);
  }

  function query<T extends Element>(
    selector: string
  ): T {

    return fixture.nativeElement.querySelector(
      selector
    ) as T;
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    currentUser.set({
      ...authenticatedUser
    });

    authServiceMock.logout.mockImplementation(() => {
      currentUser.set(null);
    });

    await TestBed.configureTestingModule({
      imports: [WorkerLayout],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(
      WorkerLayout
    );

    component = fixture.componentInstance;

    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    vi.spyOn(router, 'navigateByUrl')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create the worker layout', () => {

    expect(component).toBeTruthy();
  });

  it('should initialize the sidebar expanded', () => {

    expect(component.sidebarCollapsed())
      .toBe(false);
  });

  it('should initialize the mobile menu closed', () => {

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should initialize the user menu closed', () => {

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should initialize logout confirmation closed', () => {

    expect(component.logoutConfirmationOpen())
      .toBe(false);
  });

  it('should expose the authentication service', () => {

    expect(component.authService)
      .toBe(authServiceMock);
  });

  // ==========================================
  // 2. INFORMACION DEL USUARIO
  // ==========================================

  it('should expose the authenticated worker', () => {

    expect(component.user())
      .toEqual(authenticatedUser);
  });

  it('should expose the worker identifier', () => {

    expect(component.user()?.userId)
      .toBe(3);
  });

  it('should expose the worker email', () => {

    expect(component.user()?.email)
      .toBe('carlos@jobi.com');
  });

  it('should expose the worker role', () => {

    expect(component.user()?.roles)
      .toContain('TRABAJADOR');
  });

  it('should display the worker full name', () => {

    expect(component.fullName())
      .toBe('Carlos Quispe');
  });

  it('should display the worker initials', () => {

    expect(component.initials())
      .toBe('CQ');
  });

  it('should display a default name without a user', () => {

    currentUser.set(null);

    expect(component.fullName())
      .toBe('Usuario');
  });

  it('should display a default initial without a user', () => {

    currentUser.set(null);

    expect(component.initials())
      .toBe('U');
  });

  it('should react to authenticated user changes', () => {

    currentUser.set({
      ...authenticatedUser,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    expect(component.fullName())
      .toBe('Ana Huaman');

    expect(component.initials())
      .toBe('AH');
  });

  it('should update user information after logout', () => {

    currentUser.set(null);

    expect(component.user()).toBeNull();

    expect(component.fullName())
      .toBe('Usuario');

    expect(component.initials())
      .toBe('U');
  });

  it('should recover user information after authentication', () => {

    currentUser.set(null);

    expect(component.fullName())
      .toBe('Usuario');

    currentUser.set(authenticatedUser);

    expect(component.fullName())
      .toBe('Carlos Quispe');

    expect(component.initials())
      .toBe('CQ');
  });

  it.each([
    ['Carlos', 'Quispe', 'Carlos Quispe', 'CQ'],
    ['Ana', 'Huaman', 'Ana Huaman', 'AH'],
    ['carlos', 'quispe', 'carlos quispe', 'CQ'],
    ['Jose Luis', 'Perez', 'Jose Luis Perez', 'JP'],
    ['Ángel', 'Ñahui', 'Ángel Ñahui', 'ÁÑ'],
    ['María', 'García', 'María García', 'MG'],
    ['C', 'Q', 'C Q', 'CQ'],
    ['', 'Quispe', ' Quispe', 'Q'],
    ['Carlos', '', 'Carlos ', 'C'],
    ['', '', ' ', '']
  ])(
    'should format user name %s %s',
    (firstName, lastName, fullName, initials) => {

      currentUser.set({
        ...authenticatedUser,
        firstName,
        lastName
      });

      expect(component.fullName())
        .toBe(fullName);

      expect(component.initials())
        .toBe(initials);
    }
  );

  // ==========================================
  // 3. OPCIONES DEL MENU
  // ==========================================

  it('should contain five worker menu items', () => {

    expect(component.menuItems)
      .toHaveLength(5);
  });

  it('should contain the correct menu order', () => {

    expect(
      component.menuItems.map(item => item.name)
    ).toEqual([
      'Panel principal',
      'Mi perfil profesional',
      'Buscar empleo',
      'Mis postulaciones',
      'Mis contratos'
    ]);
  });

  it.each([
    [
      0,
      'Panel principal',
      'dashboard',
      '/worker/dashboard'
    ],
    [
      1,
      'Mi perfil profesional',
      'profile',
      '/worker/profile'
    ],
    [
      2,
      'Buscar empleo',
      'search',
      '/worker/job-search'
    ],
    [
      3,
      'Mis postulaciones',
      'applications',
      '/worker/applications'
    ],
    [
      4,
      'Mis contratos',
      'contracts',
      '/worker/contracts'
    ]
  ] as const)(
    'should configure menu item %i correctly',
    (index, name, icon, route) => {

      expect(component.menuItems[index])
        .toEqual({
          name,
          icon,
          route
        });
    }
  );

  it('should contain unique navigation routes', () => {

    const routes = component.menuItems.map(
      item => item.route
    );

    expect(new Set(routes).size)
      .toBe(routes.length);
  });

  it('should restrict menu routes to the worker workspace', () => {

    expect(
      component.menuItems.every(
        item => item.route.startsWith('/worker/')
      )
    ).toBe(true);
  });

  it('should contain unique menu icons', () => {

    const icons = component.menuItems.map(
      item => item.icon
    );

    expect(new Set(icons).size)
      .toBe(icons.length);
  });

  // ==========================================
  // 4. CONTROL DEL SIDEBAR
  // ==========================================

  it('should collapse the sidebar', () => {

    component.toggleSidebar();

    expect(component.sidebarCollapsed())
      .toBe(true);
  });

  it('should expand a collapsed sidebar', () => {

    component.sidebarCollapsed.set(true);

    component.toggleSidebar();

    expect(component.sidebarCollapsed())
      .toBe(false);
  });

  it('should restore sidebar state after two toggles', () => {

    component.toggleSidebar();
    component.toggleSidebar();

    expect(component.sidebarCollapsed())
      .toBe(false);
  });

  it('should support repeated sidebar toggles', () => {

    for (let index = 0; index < 5; index++) {
      component.toggleSidebar();
    }

    expect(component.sidebarCollapsed())
      .toBe(true);

    component.toggleSidebar();

    expect(component.sidebarCollapsed())
      .toBe(false);
  });

  it('should not modify mobile menu when toggling sidebar', () => {

    component.mobileMenuOpen.set(true);

    component.toggleSidebar();

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  it('should not modify user menu when toggling sidebar', () => {

    component.userMenuOpen.set(true);

    component.toggleSidebar();

    expect(component.userMenuOpen())
      .toBe(true);
  });

  // ==========================================
  // 5. MENU MOVIL
  // ==========================================

  it('should open the mobile menu', () => {

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  it('should toggle an open mobile menu', () => {

    component.mobileMenuOpen.set(true);

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should restore mobile menu after two toggles', () => {

    component.toggleMobileMenu();
    component.toggleMobileMenu();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should close the mobile menu explicitly', () => {

    component.mobileMenuOpen.set(true);

    component.closeMobileMenu();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should keep an already closed mobile menu closed', () => {

    component.closeMobileMenu();
    component.closeMobileMenu();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should preserve sidebar state when closing mobile menu', () => {

    component.sidebarCollapsed.set(true);
    component.mobileMenuOpen.set(true);

    component.closeMobileMenu();

    expect(component.sidebarCollapsed())
      .toBe(true);
  });

  it('should preserve user menu when closing mobile menu', () => {

    openMenus();

    component.closeMobileMenu();

    expect(component.userMenuOpen())
      .toBe(true);
  });

  // ==========================================
  // 6. MENU DEL USUARIO
  // ==========================================

  it('should open the user menu', () => {

    component.toggleUserMenu();

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should toggle an open user menu', () => {

    component.userMenuOpen.set(true);

    component.toggleUserMenu();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should restore user menu after two toggles', () => {

    component.toggleUserMenu();
    component.toggleUserMenu();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should close the user menu explicitly', () => {

    component.userMenuOpen.set(true);

    component.closeUserMenu();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should keep a closed user menu closed', () => {

    component.closeUserMenu();
    component.closeUserMenu();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should preserve mobile menu when closing user menu', () => {

    openMenus();

    component.closeUserMenu();

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  // ==========================================
  // 7. CIERRE DE MENUS
  // ==========================================

  it('should close both menus', () => {

    openMenus();

    component.closeMenus();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should close only the currently open user menu', () => {

    component.userMenuOpen.set(true);

    component.closeMenus();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should close only the currently open mobile menu', () => {

    component.mobileMenuOpen.set(true);

    component.closeMenus();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should keep both menus closed', () => {

    component.closeMenus();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should preserve sidebar state when closing menus', () => {

    component.sidebarCollapsed.set(true);

    openMenus();

    component.closeMenus();

    expect(component.sidebarCollapsed())
      .toBe(true);
  });

  it('should not cancel logout confirmation when closing menus', () => {

    component.logoutConfirmationOpen.set(true);

    component.closeMenus();

    expect(component.logoutConfirmationOpen())
      .toBe(true);
  });

  // ==========================================
  // 8. CLIC FUERA DEL MENU
  // ==========================================

  it('should close user menu after an outside click', () => {

    component.userMenuOpen.set(true);

    const element = document.createElement('div');

    component.handleOutsideClick(
      createClickEvent(element)
    );

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should preserve user menu after clicking its container', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    component.handleOutsideClick(
      createClickEvent(container)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should preserve user menu after clicking a child element', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const button = document.createElement('button');

    container.appendChild(button);

    component.handleOutsideClick(
      createClickEvent(button)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should preserve user menu after clicking nested elements', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const button = document.createElement('button');
    const span = document.createElement('span');

    button.appendChild(span);
    container.appendChild(button);

    component.handleOutsideClick(
      createClickEvent(span)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should handle clicks on SVG elements inside user menu', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );

    const path = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'path'
    );

    svg.appendChild(path);
    container.appendChild(svg);

    component.handleOutsideClick(
      createClickEvent(path)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should close user menu after clicking an external SVG', () => {

    component.userMenuOpen.set(true);

    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );

    component.handleOutsideClick(
      createClickEvent(svg)
    );

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should ignore a null event target', () => {

    component.userMenuOpen.set(true);

    component.handleOutsideClick(
      createClickEvent(null)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should ignore document event targets', () => {

    component.userMenuOpen.set(true);

    component.handleOutsideClick(
      createClickEvent(document)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should ignore window event targets', () => {

    component.userMenuOpen.set(true);

    component.handleOutsideClick(
      createClickEvent(window)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should ignore text node event targets', () => {

    component.userMenuOpen.set(true);

    const textNode = document.createTextNode(
      'Texto de prueba'
    );

    component.handleOutsideClick(
      createClickEvent(textNode)
    );

    expect(component.userMenuOpen())
      .toBe(true);
  });

  it('should keep a closed menu closed after outside click', () => {

    component.handleOutsideClick(
      createClickEvent(document.body)
    );

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should preserve mobile menu after outside click', () => {

    openMenus();

    component.handleOutsideClick(
      createClickEvent(document.body)
    );

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  // ==========================================
  // 9. NAVEGACION
  // ==========================================

  it('should navigate to the home page', () => {

    component.goHome();

    expect(router.navigate)
      .toHaveBeenCalledWith(['/']);
  });

  it('should navigate to the professional profile', () => {

    component.goToMyProfile();

    expect(router.navigate)
      .toHaveBeenCalledWith([
        '/worker/profile'
      ]);
  });

  it('should close user menu before profile navigation', () => {

    component.userMenuOpen.set(true);

    vi.mocked(router.navigate)
      .mockImplementation(() => {

        expect(component.userMenuOpen())
          .toBe(false);

        return Promise.resolve(true);
      });

    component.goToMyProfile();

    expect(router.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should preserve the mobile menu during profile navigation', () => {

    openMenus();

    component.goToMyProfile();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  it('should not log out during home navigation', () => {

    component.goHome();

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();
  });

  it('should not log out during profile navigation', () => {

    component.goToMyProfile();

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();
  });

  // ==========================================
  // 10. SOLICITUD DE CIERRE DE SESION
  // ==========================================

  it('should open logout confirmation', () => {

    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);
  });

  it('should close user menu when requesting logout', () => {

    component.userMenuOpen.set(true);

    component.requestLogout();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should close mobile menu when requesting logout', () => {

    component.mobileMenuOpen.set(true);

    component.requestLogout();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should close both menus before logout confirmation', () => {

    openMenus();

    component.requestLogout();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);

    expect(component.logoutConfirmationOpen())
      .toBe(true);
  });

  it('should not end the session before confirmation', () => {

    component.requestLogout();

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();

    expect(component.user())
      .toEqual(authenticatedUser);
  });

  it('should not navigate before logout confirmation', () => {

    component.requestLogout();

    expect(router.navigate)
      .not.toHaveBeenCalled();
  });

  it('should keep confirmation open after repeated requests', () => {

    component.requestLogout();
    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();
  });

  // ==========================================
  // 11. CANCELACION DEL CIERRE DE SESION
  // ==========================================

  it('should cancel logout confirmation', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);
  });

  it('should preserve the session after cancelling logout', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();

    expect(component.user())
      .toEqual(authenticatedUser);
  });

  it('should not navigate after cancelling logout', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(router.navigate)
      .not.toHaveBeenCalled();
  });

  it('should allow requesting logout after cancellation', () => {

    component.requestLogout();
    component.cancelLogout();
    component.requestLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(true);
  });

  it('should handle cancelling a closed confirmation', () => {

    component.cancelLogout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);
  });

  // ==========================================
  // 12. CONFIRMACION DEL CIERRE DE SESION
  // ==========================================

  it('should call the authentication logout service', () => {

    component.requestLogout();

    component.logout();

    expect(authServiceMock.logout)
      .toHaveBeenCalledTimes(1);
  });

  it('should close logout confirmation after logout', () => {

    component.requestLogout();

    component.logout();

    expect(component.logoutConfirmationOpen())
      .toBe(false);
  });

  it('should close user menu after logout', () => {

    component.userMenuOpen.set(true);

    component.logout();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should close mobile menu after logout', () => {

    component.mobileMenuOpen.set(true);

    component.logout();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should navigate home after logout', () => {

    component.logout();

    expect(router.navigate)
      .toHaveBeenCalledWith(['/']);
  });

  it('should clear authenticated user after logout', () => {

    component.logout();

    expect(component.user())
      .toBeNull();

    expect(component.fullName())
      .toBe('Usuario');

    expect(component.initials())
      .toBe('U');
  });

  it('should end the session before navigating home', () => {

    vi.mocked(router.navigate)
      .mockImplementation(() => {

        expect(authServiceMock.logout)
          .toHaveBeenCalledTimes(1);

        expect(component.user())
          .toBeNull();

        return Promise.resolve(true);
      });

    component.logout();

    expect(router.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should close all menus and confirmation after logout', () => {

    openMenus();

    component.logoutConfirmationOpen.set(true);

    component.logout();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);

    expect(component.logoutConfirmationOpen())
      .toBe(false);
  });

  it('should preserve sidebar preference after logout', () => {

    component.sidebarCollapsed.set(true);

    component.logout();

    expect(component.sidebarCollapsed())
      .toBe(true);
  });

  // ==========================================
  // 13. RENDERIZADO DEL HTML
  // ==========================================

  it('should render the worker workspace', () => {

    fixture.detectChanges();

    expect(query('.workspace'))
      .not.toBeNull();

    expect(query('.sidebar'))
      .not.toBeNull();

    expect(query('.topbar'))
      .not.toBeNull();

    expect(query('.workspace-content'))
      .not.toBeNull();
  });

  it('should render the worker full name', () => {

    fixture.detectChanges();

    expect(
      query('.user-information strong')
        .textContent?.trim()
    ).toBe('Carlos Quispe');
  });

  it('should render the worker initials', () => {

    fixture.detectChanges();

    expect(
      query('.user-avatar')
        .textContent?.trim()
    ).toBe('CQ');
  });

  it('should render the worker role label', () => {

    fixture.detectChanges();

    expect(
      query('.user-information small')
        .textContent?.trim()
    ).toBe('Trabajador');
  });

  it('should render fallback user information', () => {

    currentUser.set(null);

    fixture.detectChanges();

    expect(
      query('.user-information strong')
        .textContent?.trim()
    ).toBe('Usuario');

    expect(
      query('.user-avatar')
        .textContent?.trim()
    ).toBe('U');
  });

  it('should render updated user information', () => {

    fixture.detectChanges();

    currentUser.set({
      ...authenticatedUser,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    fixture.detectChanges();

    expect(
      query('.user-information strong')
        .textContent?.trim()
    ).toBe('Ana Huaman');

    expect(
      query('.user-avatar')
        .textContent?.trim()
    ).toBe('AH');
  });

  it('should render all five navigation links', () => {

    fixture.detectChanges();

    const links = fixture.nativeElement
      .querySelectorAll('.sidebar-nav .nav-item');

    expect(links.length).toBe(5);
  });

  it('should render correct navigation link labels', () => {

    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.sidebar-nav .nav-item'
      )
    ) as HTMLAnchorElement[];

    expect(
      links.map(link =>
        link.getAttribute('aria-label')
      )
    ).toEqual(
      component.menuItems.map(item => item.name)
    );
  });

  it('should render correct navigation link destinations', () => {

    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.sidebar-nav .nav-item'
      )
    ) as HTMLAnchorElement[];

    expect(
      links.map(link =>
        link.getAttribute('href')
      )
    ).toEqual(
      component.menuItems.map(item => item.route)
    );
  });

  it('should render an icon for each navigation item', () => {

    fixture.detectChanges();

    const icons = fixture.nativeElement
      .querySelectorAll('.sidebar-nav .nav-icon svg');

    expect(icons.length).toBe(5);
  });

  it('should render the router outlet', () => {

    fixture.detectChanges();

    expect(query('router-outlet'))
      .not.toBeNull();
  });

  it('should render the workspace footer', () => {

    fixture.detectChanges();

    expect(
      query('.workspace-footer').textContent
    ).toContain('JOBI');
  });

  it('should keep unavailable notifications disabled', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.notification-button'
    );

    expect(button.disabled).toBe(true);

    expect(button.title)
      .toBe('Notificaciones próximamente');
  });

  // ==========================================
  // 14. INTERACCIONES DEL SIDEBAR
  // ==========================================

  it('should collapse sidebar after clicking its button', () => {

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.sidebar-toggle'
    ).click();

    fixture.detectChanges();

    expect(component.sidebarCollapsed())
      .toBe(true);

    expect(
      query('.workspace').classList
        .contains('sidebar-collapsed')
    ).toBe(true);
  });

  it('should expand sidebar after clicking its button again', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.sidebar-toggle'
    );

    button.click();

    fixture.detectChanges();

    button.click();

    fixture.detectChanges();

    expect(component.sidebarCollapsed())
      .toBe(false);

    expect(
      query('.workspace').classList
        .contains('sidebar-collapsed')
    ).toBe(false);
  });

  it('should update sidebar accessibility state', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.sidebar-toggle'
    );

    expect(button.getAttribute('aria-expanded'))
      .toBe('true');

    button.click();

    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded'))
      .toBe('false');
  });

  it('should display navigation tooltips when collapsed', () => {

    component.sidebarCollapsed.set(true);

    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.sidebar-nav .nav-item'
      )
    ) as HTMLAnchorElement[];

    expect(
      links.map(link => link.title)
    ).toEqual(
      component.menuItems.map(item => item.name)
    );
  });

  it('should remove navigation tooltips when expanded', () => {

    component.sidebarCollapsed.set(false);

    fixture.detectChanges();

    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.sidebar-nav .nav-item'
      )
    ) as HTMLAnchorElement[];

    expect(
      links.every(link =>
        !link.hasAttribute('title')
      )
    ).toBe(true);
  });

  // ==========================================
  // 15. INTERACCIONES DEL MENU MOVIL
  // ==========================================

  it('should open mobile menu after clicking its button', () => {

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.mobile-menu-button'
    ).click();

    fixture.detectChanges();

    expect(component.mobileMenuOpen())
      .toBe(true);

    expect(query('.mobile-overlay'))
      .not.toBeNull();
  });

  it('should apply mobile menu workspace class', () => {

    component.mobileMenuOpen.set(true);

    fixture.detectChanges();

    expect(
      query('.workspace').classList
        .contains('mobile-menu-open')
    ).toBe(true);
  });

  it('should close mobile menu after clicking its overlay', () => {

    component.mobileMenuOpen.set(true);

    fixture.detectChanges();

    query<HTMLElement>(
      '.mobile-overlay'
    ).click();

    fixture.detectChanges();

    expect(component.mobileMenuOpen())
      .toBe(false);

    expect(query('.mobile-overlay'))
      .toBeNull();
  });

  it('should update mobile menu accessibility state', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.mobile-menu-button'
    );

    expect(button.getAttribute('aria-expanded'))
      .toBe('false');

    button.click();

    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded'))
      .toBe('true');
  });

  it('should close mobile menu after selecting a navigation item', () => {

    component.mobileMenuOpen.set(true);

    fixture.detectChanges();

    query<HTMLAnchorElement>(
      '.sidebar-nav .nav-item'
    ).click();

    fixture.detectChanges();

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  // ==========================================
  // 16. INTERACCIONES DEL MENU DE USUARIO
  // ==========================================

  it('should not render dropdown initially', () => {

    fixture.detectChanges();

    expect(query('.user-dropdown'))
      .toBeNull();
  });

  it('should open user dropdown after clicking account button', () => {

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.user-menu-button'
    ).click();

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(true);

    expect(query('.user-dropdown'))
      .not.toBeNull();
  });

  it('should close dropdown after clicking account button again', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.user-menu-button'
    );

    button.click();

    fixture.detectChanges();

    button.click();

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(query('.user-dropdown'))
      .toBeNull();
  });

  it('should render the authenticated user email in dropdown', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    expect(
      query('.dropdown-header span')
        .textContent?.trim()
    ).toBe('carlos@jobi.com');
  });

  it('should render three dropdown actions', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    const buttons = fixture.nativeElement
      .querySelectorAll('.dropdown-item');

    expect(buttons.length).toBe(3);
  });

  it('should update account menu accessibility state', () => {

    fixture.detectChanges();

    const button = query<HTMLButtonElement>(
      '.user-menu-button'
    );

    expect(button.getAttribute('aria-expanded'))
      .toBe('false');

    button.click();

    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded'))
      .toBe('true');
  });

  it('should rotate dropdown icon when menu opens', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    expect(
      query('.chevron-icon').classList
        .contains('rotated')
    ).toBe(true);
  });

  it('should navigate to profile after clicking dropdown action', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.user-dropdown .dropdown-item'
    ).click();

    fixture.detectChanges();

    expect(router.navigate)
      .toHaveBeenCalledWith([
        '/worker/profile'
      ]);

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should navigate home after clicking dropdown home action', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    const buttons = fixture.nativeElement
      .querySelectorAll('.dropdown-item');

    buttons[1].click();

    expect(router.navigate)
      .toHaveBeenCalledWith(['/']);
  });

  // ==========================================
  // 17. EVENTOS REALES DEL DOCUMENTO
  // ==========================================

  it('should close menus after pressing Escape', () => {

    openMenus();

    fixture.detectChanges();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true
      })
    );

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(false);

    expect(component.mobileMenuOpen())
      .toBe(false);
  });

  it('should preserve menus after pressing another key', () => {

    openMenus();

    fixture.detectChanges();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true
      })
    );

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(true);

    expect(component.mobileMenuOpen())
      .toBe(true);
  });

  it('should close user menu after a real document click', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    document.body.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true
      })
    );

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should preserve menu after clicking inside dropdown', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    query<HTMLElement>(
      '.dropdown-header'
    ).click();

    fixture.detectChanges();

    expect(component.userMenuOpen())
      .toBe(true);
  });

  // ==========================================
  // 18. INTERACCIONES DE CIERRE DE SESION
  // ==========================================

  it('should request logout after clicking sidebar logout button', () => {

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.logout-button'
    ).click();

    fixture.detectChanges();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();
  });

  it('should request logout after clicking dropdown logout button', () => {

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.logout-item'
    ).click();

    fixture.detectChanges();

    expect(component.logoutConfirmationOpen())
      .toBe(true);

    expect(component.userMenuOpen())
      .toBe(false);
  });

  it('should render the logout confirmation component', () => {

    fixture.detectChanges();

    expect(
      query('app-logout-confirmation')
    ).not.toBeNull();
  });

  it('should preserve authentication until logout is confirmed', () => {

    fixture.detectChanges();

    query<HTMLButtonElement>(
      '.logout-button'
    ).click();

    fixture.detectChanges();

    expect(component.user())
      .toEqual(authenticatedUser);

    component.cancelLogout();

    fixture.detectChanges();

    expect(component.logoutConfirmationOpen())
      .toBe(false);

    expect(authServiceMock.logout)
      .not.toHaveBeenCalled();
  });

});