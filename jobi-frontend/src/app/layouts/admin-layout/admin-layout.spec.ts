import {
  ComponentFixture,
  TestBed
} from '@angular/core/testing';

import {
  Component,
  signal
} from '@angular/core';

import {
  provideRouter,
  Router,
  RouterLink,
  RouterOutlet
} from '@angular/router';

import { By } from '@angular/platform-browser';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AdminLayout } from './admin-layout';

import { AuthService } from '../../core/services/auth.service';

import { LoginResponse } from '../../core/models/auth.model';

import {
  LogoutConfirmation
} from '../../shared/components/logout-confirmation/logout-confirmation';

@Component({
  standalone: true,
  template: ''
})
class TestDestination {}

describe('AdminLayout', () => {

  let fixture: ComponentFixture<AdminLayout>;
  let component: AdminLayout;
  let router: Router;

  let currentUser: ReturnType<typeof signal<LoginResponse | null>>;
  let logoutMock: ReturnType<typeof vi.fn>;

  // ==========================================
  // DATOS DE PRUEBA
  // ==========================================

  const admin: LoginResponse = {
    token: 'admin-test-token',
    tokenType: 'Bearer',
    userId: 1,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'admin@jobi.test',
    roles: ['ADMIN']
  };

  const menuItems = [
    {
      name: 'Inicio administrativo',
      icon: 'dashboard',
      route: '/admin/dashboard'
    },
    {
      name: 'Usuarios',
      icon: 'users',
      route: '/admin/users'
    },
    {
      name: 'Empleadores',
      icon: 'employers',
      route: '/admin/employers'
    },
    {
      name: 'Ofertas laborales',
      icon: 'jobOffers',
      route: '/admin/job-offers'
    },
    {
      name: 'Postulaciones',
      icon: 'applications',
      route: '/admin/applications'
    },
    {
      name: 'Contratos',
      icon: 'contracts',
      route: '/admin/contracts'
    }
  ];

  // ==========================================
  // FUNCIONES AUXILIARES
  // ==========================================

  function query<T extends Element = HTMLElement>(
    selector: string
  ): T | null {
    const root = fixture.nativeElement as HTMLElement;
    return root.querySelector<T>(selector);
  }

  function queryAll<T extends Element = HTMLElement>(
    selector: string
  ): T[] {
    const root = fixture.nativeElement as HTMLElement;
    return Array.from(root.querySelectorAll<T>(selector));
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function click(selector: string): void {
    const element = query<HTMLElement>(selector);

    if (!element) {
      throw new Error(`Elemento no encontrado: ${selector}`);
    }

    element.click();
    fixture.detectChanges();
  }

  function openMenus(): void {
    component.userMenuOpen.set(true);
    component.mobileMenuOpen.set(true);
  }

  function confirmation(): LogoutConfirmation {
    return fixture.debugElement.query(
      By.directive(LogoutConfirmation)
    ).componentInstance as LogoutConfirmation;
  }

  beforeEach(async () => {

    currentUser = signal<LoginResponse | null>(admin);

    logoutMock = vi.fn().mockImplementation(() => {
      currentUser.set(null);
    });

    await TestBed.configureTestingModule({
      imports: [AdminLayout],
      providers: [
        provideRouter([
          {
            path: '',
            component: TestDestination
          },
          ...menuItems.map(item => ({
            path: item.route.substring(1),
            component: TestDestination
          }))
        ]),
        {
          provide: AuthService,
          useValue: {
            currentUser: currentUser.asReadonly(),
            logout: logoutMock
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminLayout);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create administrator layout', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize expanded sidebar', () => {
    expect(component.sidebarCollapsed()).toBe(false);
  });

  it('should initialize closed mobile menu', () => {
    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should initialize closed user menu', () => {
    expect(component.userMenuOpen()).toBe(false);
  });

  it('should initialize closed logout confirmation', () => {
    expect(component.logoutConfirmationOpen()).toBe(false);
  });

  it('should expose authenticated administrator', () => {
    expect(component.user()).toEqual(admin);
  });

  it('should inject authentication service', () => {
    expect(component.authService)
      .toBe(TestBed.inject(AuthService));
  });

  // ==========================================
  // 2. INFORMACION DEL USUARIO
  // ==========================================

  it('should calculate administrator full name', () => {
    expect(component.fullName()).toBe('Carlos Quispe');
  });

  it('should calculate administrator initials', () => {
    expect(component.initials()).toBe('CQ');
  });

  it('should return default name without session', () => {
    currentUser.set(null);
    expect(component.fullName()).toBe('Administrador');
  });

  it('should return default initials without session', () => {
    currentUser.set(null);
    expect(component.initials()).toBe('A');
  });

  const nameCases = [
    ['José', 'Huamán', 'José Huamán', 'JH'],
    ['María', 'Flores', 'María Flores', 'MF'],
    ['Luis', 'Torres', 'Luis Torres', 'LT'],
    ['Ana', 'García', 'Ana García', 'AG'],
    ['carlos', 'quispe', 'carlos quispe', 'CQ'],
    ['Ángel', 'Ñahui', 'Ángel Ñahui', 'ÁÑ'],
    ['José Carlos', 'Quispe Flores', 'José Carlos Quispe Flores', 'JQ'],
    ['R', 'Z', 'R Z', 'RZ'],
    ['', 'Quispe', ' Quispe', 'Q'],
    ['Carlos', '', 'Carlos ', 'C'],
    ['', '', ' ', '']
  ];

  it.each(nameCases)(
    'should calculate name and initials for %s %s',
    (firstName, lastName, fullName, initials) => {

      currentUser.set({
        ...admin,
        firstName,
        lastName
      });

      expect(component.fullName()).toBe(fullName);
      expect(component.initials()).toBe(initials);
    }
  );

  it('should update computed values when session changes', () => {

    expect(component.fullName()).toBe('Carlos Quispe');

    currentUser.set({
      ...admin,
      firstName: 'Ana',
      lastName: 'Flores'
    });

    expect(component.fullName()).toBe('Ana Flores');
    expect(component.initials()).toBe('AF');
  });

  it('should restore default values after session removal', () => {

    expect(component.initials()).toBe('CQ');

    currentUser.set(null);

    expect(component.fullName()).toBe('Administrador');
    expect(component.initials()).toBe('A');
  });

  it('should restore user values after authentication', () => {

    currentUser.set(null);

    expect(component.fullName()).toBe('Administrador');

    currentUser.set(admin);

    expect(component.fullName()).toBe('Carlos Quispe');
    expect(component.initials()).toBe('CQ');
  });

  // ==========================================
  // 3. CONFIGURACION DEL MENU
  // ==========================================

  it('should contain six administrative modules', () => {
    expect(component.menuItems).toHaveLength(6);
  });

  it('should contain expected menu configuration', () => {
    expect(component.menuItems).toEqual(menuItems);
  });

  it.each(menuItems)(
    'should configure administrative route $route',
    expected => {

      const item = component.menuItems.find(
        entry => entry.route === expected.route
      );

      expect(item).toEqual(expected);
    }
  );

  it('should not contain duplicate routes', () => {

    const routes = component.menuItems.map(
      item => item.route
    );

    expect(new Set(routes).size).toBe(routes.length);
  });

  it('should not contain duplicate menu names', () => {

    const names = component.menuItems.map(
      item => item.name
    );

    expect(new Set(names).size).toBe(names.length);
  });

  it('should not contain duplicate icons', () => {

    const icons = component.menuItems.map(
      item => item.icon
    );

    expect(new Set(icons).size).toBe(icons.length);
  });

  it('should contain only administrative module routes', () => {

    expect(
      component.menuItems.every(
        item => item.route.startsWith('/admin/')
      )
    ).toBe(true);
  });

  // ==========================================
  // 4. MENU LATERAL
  // ==========================================

  it('should collapse sidebar', () => {

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(true);
  });

  it('should expand collapsed sidebar', () => {

    component.sidebarCollapsed.set(true);

    component.toggleSidebar();

    expect(component.sidebarCollapsed()).toBe(false);
  });

  it('should alternate sidebar state repeatedly', () => {

    component.toggleSidebar();
    expect(component.sidebarCollapsed()).toBe(true);

    component.toggleSidebar();
    expect(component.sidebarCollapsed()).toBe(false);

    component.toggleSidebar();
    expect(component.sidebarCollapsed()).toBe(true);
  });

  it('should preserve mobile state when toggling sidebar', () => {

    component.mobileMenuOpen.set(true);

    component.toggleSidebar();

    expect(component.mobileMenuOpen()).toBe(true);
  });

  it('should preserve user menu when toggling sidebar directly', () => {

    component.userMenuOpen.set(true);

    component.toggleSidebar();

    expect(component.userMenuOpen()).toBe(true);
  });

  // ==========================================
  // 5. MENU MOVIL
  // ==========================================

  it('should open mobile menu', () => {

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(true);
  });

  it('should close mobile menu using toggle', () => {

    component.mobileMenuOpen.set(true);

    component.toggleMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should close mobile menu explicitly', () => {

    component.mobileMenuOpen.set(true);

    component.closeMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should keep closed mobile menu closed', () => {

    component.closeMobileMenu();

    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should preserve sidebar state when closing mobile menu', () => {

    component.sidebarCollapsed.set(true);
    component.mobileMenuOpen.set(true);

    component.closeMobileMenu();

    expect(component.sidebarCollapsed()).toBe(true);
  });

  it('should preserve user menu when closing mobile menu directly', () => {

    openMenus();

    component.closeMobileMenu();

    expect(component.userMenuOpen()).toBe(true);
    expect(component.mobileMenuOpen()).toBe(false);
  });

  // ==========================================
  // 6. MENU DE USUARIO
  // ==========================================

  it('should open user menu', () => {

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should close user menu using toggle', () => {

    component.userMenuOpen.set(true);

    component.toggleUserMenu();

    expect(component.userMenuOpen()).toBe(false);
  });

  it('should close user menu explicitly', () => {

    component.userMenuOpen.set(true);

    component.closeUserMenu();

    expect(component.userMenuOpen()).toBe(false);
  });

  it('should keep closed user menu closed', () => {

    component.closeUserMenu();

    expect(component.userMenuOpen()).toBe(false);
  });

  it('should preserve mobile menu when closing user menu directly', () => {

    openMenus();

    component.closeUserMenu();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(true);
  });

  // ==========================================
  // 7. CIERRE DE MENUS
  // ==========================================

  it.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false]
  ])(
    'should close menus with user=%s and mobile=%s',
    (userOpen, mobileOpen) => {

      component.userMenuOpen.set(userOpen);
      component.mobileMenuOpen.set(mobileOpen);

      component.closeMenus();

      expect(component.userMenuOpen()).toBe(false);
      expect(component.mobileMenuOpen()).toBe(false);
    }
  );

  it('should preserve sidebar when closing menus', () => {

    component.sidebarCollapsed.set(true);

    openMenus();

    component.closeMenus();

    expect(component.sidebarCollapsed()).toBe(true);
  });

  it('should preserve logout confirmation when closing menus', () => {

    component.logoutConfirmationOpen.set(true);

    component.closeMenus();

    expect(component.logoutConfirmationOpen()).toBe(true);
  });

  it('should close menus when Escape is pressed', () => {

    fixture.detectChanges();

    openMenus();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true
      })
    );

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should not close menus when Enter is pressed', () => {

    fixture.detectChanges();

    openMenus();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true
      })
    );

    expect(component.userMenuOpen()).toBe(true);
    expect(component.mobileMenuOpen()).toBe(true);
  });

  // ==========================================
  // 8. CLIC FUERA DEL MENU
  // ==========================================

  function mouseEvent(target: EventTarget | null): MouseEvent {

    const event = new MouseEvent('click');

    Object.defineProperty(event, 'target', {
      value: target
    });

    return event;
  }

  it('should close user menu when clicking outside', () => {

    component.userMenuOpen.set(true);

    const outside = document.createElement('div');

    component.handleOutsideClick(mouseEvent(outside));

    expect(component.userMenuOpen()).toBe(false);
  });

  it('should keep user menu open when clicking container', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    component.handleOutsideClick(mouseEvent(container));

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should keep user menu open when clicking nested element', () => {

    component.userMenuOpen.set(true);

    const container = document.createElement('div');

    container.className = 'user-menu-container';

    const child = document.createElement('span');

    container.appendChild(child);

    component.handleOutsideClick(mouseEvent(child));

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should ignore null click target', () => {

    component.userMenuOpen.set(true);

    component.handleOutsideClick(mouseEvent(null));

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should ignore document click target', () => {

    component.userMenuOpen.set(true);

    component.handleOutsideClick(mouseEvent(document));

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should ignore text node click target', () => {

    component.userMenuOpen.set(true);

    const node = document.createTextNode('Texto');

    component.handleOutsideClick(mouseEvent(node));

    expect(component.userMenuOpen()).toBe(true);
  });

  it('should preserve mobile menu when clicking outside', () => {

    openMenus();

    component.handleOutsideClick(
      mouseEvent(document.createElement('div'))
    );

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(true);
  });

  it('should close user menu on actual document click', () => {

    fixture.detectChanges();

    component.userMenuOpen.set(true);

    fixture.detectChanges();

    document.body.click();

    expect(component.userMenuOpen()).toBe(false);
  });

  // ==========================================
  // 9. NAVEGACION PRINCIPAL
  // ==========================================

  it('should navigate to home page', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.goHome();

    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('should not logout when navigating home', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.goHome();

    expect(logoutMock).not.toHaveBeenCalled();
    expect(component.user()).toEqual(admin);
  });

  // ==========================================
  // 10. SOLICITUD DE CIERRE DE SESION
  // ==========================================

  it('should open logout confirmation', () => {

    component.requestLogout();

    expect(component.logoutConfirmationOpen()).toBe(true);
  });

  it('should close user menu when requesting logout', () => {

    component.userMenuOpen.set(true);

    component.requestLogout();

    expect(component.userMenuOpen()).toBe(false);
  });

  it('should close mobile menu when requesting logout', () => {

    component.mobileMenuOpen.set(true);

    component.requestLogout();

    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should close both menus when requesting logout', () => {

    openMenus();

    component.requestLogout();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);
    expect(component.logoutConfirmationOpen()).toBe(true);
  });

  it('should not terminate session before confirmation', () => {

    component.requestLogout();

    expect(logoutMock).not.toHaveBeenCalled();
    expect(component.user()).toEqual(admin);
  });

  it('should not navigate before logout confirmation', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.requestLogout();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('should preserve sidebar when requesting logout', () => {

    component.sidebarCollapsed.set(true);

    component.requestLogout();

    expect(component.sidebarCollapsed()).toBe(true);
  });

  // ==========================================
  // 11. CANCELACION DE CIERRE DE SESION
  // ==========================================

  it('should cancel logout confirmation', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(component.logoutConfirmationOpen()).toBe(false);
  });

  it('should preserve session after cancelling logout', () => {

    component.requestLogout();

    component.cancelLogout();

    expect(logoutMock).not.toHaveBeenCalled();
    expect(component.user()).toEqual(admin);
  });

  it('should not navigate after cancelling logout', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.requestLogout();
    component.cancelLogout();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('should allow reopening logout confirmation', () => {

    component.requestLogout();
    component.cancelLogout();
    component.requestLogout();

    expect(component.logoutConfirmationOpen()).toBe(true);
  });

  // ==========================================
  // 12. CONFIRMACION DE CIERRE DE SESION
  // ==========================================

  it('should invoke authentication logout', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.logout();

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('should close confirmation after logout', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.requestLogout();
    component.logout();

    expect(component.logoutConfirmationOpen()).toBe(false);
  });

  it('should close both menus after logout', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    openMenus();

    component.logout();

    expect(component.userMenuOpen()).toBe(false);
    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('should navigate home after logout', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.logout();

    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('should clear current user after logout', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.logout();

    expect(component.user()).toBeNull();
  });

  it('should restore default identity after logout', () => {

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.logout();

    expect(component.fullName()).toBe('Administrador');
    expect(component.initials()).toBe('A');
  });

  it('should logout before navigating home', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    component.logout();

    expect(logoutMock.mock.invocationCallOrder[0])
      .toBeLessThan(navigate.mock.invocationCallOrder[0]);
  });

  // ==========================================
  // 13. ESTRUCTURA HTML
  // ==========================================

  it.each([
    '.workspace',
    '.sidebar',
    '.sidebar-header',
    '.workspace-label',
    '.sidebar-nav',
    '.sidebar-bottom',
    '.sidebar-footer',
    '.main-wrapper',
    '.topbar',
    '.topbar-left',
    '.topbar-actions',
    '.workspace-content',
    '.workspace-footer',
    '.user-menu-container',
    '.breadcrumb'
  ])(
    'should render layout element %s',
    selector => {

      fixture.detectChanges();

      expect(query(selector)).not.toBeNull();
    }
  );

  it('should render JOBI brand', () => {

    fixture.detectChanges();

    expect(text('.brand-icon')).toBe('J');
    expect(text('.brand-text')).toBe('JOBI.');
  });

  it('should render administrative workspace', () => {

    fixture.detectChanges();

    expect(text('.workspace-info strong'))
      .toBe('Administración');

    expect(text('.workspace-info small'))
      .toBe('Administrador');
  });

  it('should render main menu title', () => {

    fixture.detectChanges();

    expect(text('.nav-section-title'))
      .toBe('MENÚ PRINCIPAL');
  });

  it('should render administrative breadcrumb', () => {

    fixture.detectChanges();

    expect(text('.breadcrumb strong'))
      .toBe('Administración');
  });

  it('should render sidebar footer', () => {

    fixture.detectChanges();

    expect(text('.sidebar-footer'))
      .toContain('JOBI © 2026');

    expect(text('.sidebar-footer'))
      .toContain('Abancay, Apurímac');
  });

  it('should render workspace footer', () => {

    fixture.detectChanges();

    expect(text('.workspace-footer'))
      .toContain('Todos los derechos reservados.');

    expect(text('.workspace-footer'))
      .toContain('Conectamos talento con oportunidades.');
  });

  it('should render router outlet', () => {

    fixture.detectChanges();

    expect(
      fixture.debugElement.query(By.directive(RouterOutlet))
    ).not.toBeNull();
  });

  // ==========================================
  // 14. INTERFAZ DEL MENU LATERAL
  // ==========================================

  it('should render expanded sidebar initially', () => {

    fixture.detectChanges();

    expect(
      query('.workspace')?.classList.contains('sidebar-collapsed')
    ).toBe(false);
  });

  it('should collapse sidebar using HTML button', () => {

    fixture.detectChanges();

    click('.sidebar-toggle');

    expect(component.sidebarCollapsed()).toBe(true);

    expect(
      query('.workspace')?.classList.contains('sidebar-collapsed')
    ).toBe(true);
  });

  it('should expand sidebar using HTML button', () => {

    fixture.detectChanges();

    click('.sidebar-toggle');
    click('.sidebar-toggle');

    expect(component.sidebarCollapsed()).toBe(false);

    expect(
      query('.workspace')?.classList.contains('sidebar-collapsed')
    ).toBe(false);
  });

  it('should update sidebar accessibility state', () => {

    fixture.detectChanges();

    expect(query('.sidebar-toggle')?.getAttribute('aria-expanded'))
      .toBe('true');

    click('.sidebar-toggle');

    expect(query('.sidebar-toggle')?.getAttribute('aria-expanded'))
      .toBe('false');
  });

  it('should render sidebar toggle label', () => {

    fixture.detectChanges();

    expect(query('.sidebar-toggle')?.getAttribute('aria-label'))
      .toBe('Alternar menú lateral');
  });

  it('should render six administrative navigation links', () => {

    fixture.detectChanges();

    expect(queryAll('.sidebar-nav a.nav-item'))
      .toHaveLength(6);
  });

  it.each(menuItems)(
    'should render navigation link $name',
    expected => {

      fixture.detectChanges();

      const link = queryAll<HTMLAnchorElement>(
        '.sidebar-nav a.nav-item'
      ).find(item =>
        item.getAttribute('href') === expected.route
      );

      expect(link).toBeDefined();

      expect(link?.getAttribute('aria-label'))
        .toBe(expected.name);

      expect(link?.querySelector('.nav-label')?.textContent?.trim())
        .toBe(expected.name);
    }
  );

  it.each(menuItems)(
    'should render collapsed tooltip for $name',
    expected => {

      component.sidebarCollapsed.set(true);

      fixture.detectChanges();

      const link = queryAll<HTMLAnchorElement>(
        '.sidebar-nav a.nav-item'
      ).find(item =>
        item.getAttribute('href') === expected.route
      );

      expect(link?.getAttribute('title'))
        .toBe(expected.name);
    }
  );

  it('should remove tooltips when sidebar expands', () => {

    fixture.detectChanges();

    click('.sidebar-toggle');
    click('.sidebar-toggle');

    for (const link of queryAll('.sidebar-nav a.nav-item')) {
      expect(link.hasAttribute('title')).toBe(false);
    }
  });

  // ==========================================
  // 15. ICONOS Y NAVEGACION
  // ==========================================

  it('should render six navigation SVG icons', () => {

    fixture.detectChanges();

    expect(queryAll('.sidebar-nav .nav-icon svg'))
      .toHaveLength(6);
  });

  it('should hide decorative navigation icons', () => {

    fixture.detectChanges();

    for (const svg of queryAll('.sidebar-nav svg')) {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('should render dashboard icon with four rectangles', () => {

    fixture.detectChanges();

    const link = query('.sidebar-nav a[href="/admin/dashboard"]');

    expect(link?.querySelectorAll('svg rect').length)
      .toBe(4);
  });

  it('should render users icon with circle', () => {

    fixture.detectChanges();

    expect(query('.sidebar-nav a[href="/admin/users"] svg circle'))
      .not.toBeNull();
  });

  it.each([
    '/admin/employers',
    '/admin/job-offers',
    '/admin/applications'
  ])(
    'should render rectangle and path icon for %s',
    route => {

      fixture.detectChanges();

      const link = query(`.sidebar-nav a[href="${route}"]`);

      expect(link?.querySelector('svg rect')).not.toBeNull();
      expect(link?.querySelector('svg path')).not.toBeNull();
    }
  );

  it('should render contracts icon', () => {

    fixture.detectChanges();

    expect(query('.sidebar-nav a[href="/admin/contracts"] svg path'))
      .not.toBeNull();
  });

  it('should render RouterLink directives', () => {

    fixture.detectChanges();

    expect(
      fixture.debugElement.queryAll(By.directive(RouterLink))
    ).toHaveLength(8);
  });

  it.each(menuItems)(
    'should navigate to administrative module $name',
    async expected => {

      fixture.detectChanges();

      component.mobileMenuOpen.set(true);

      fixture.detectChanges();

      click(`.sidebar-nav a[href="${expected.route}"]`);

      await fixture.whenStable();

      expect(router.url).toBe(expected.route);
      expect(component.mobileMenuOpen()).toBe(false);
    }
  );

  it('should render brand link to home', () => {

    fixture.detectChanges();

    expect(query('.brand')?.getAttribute('href')).toBe('/');
  });

  it('should render return home link', () => {

    fixture.detectChanges();

    expect(
      query('a[aria-label="Volver al inicio"]')?.getAttribute('href')
    ).toBe('/');
  });

  // ==========================================
  // 16. INTERFAZ DEL MENU MOVIL
  // ==========================================

  it('should not render overlay initially', () => {

    fixture.detectChanges();

    expect(query('.mobile-overlay')).toBeNull();
  });

  it('should open mobile menu using HTML button', () => {

    fixture.detectChanges();

    click('.mobile-menu-button');

    expect(component.mobileMenuOpen()).toBe(true);

    expect(query('.mobile-overlay')).not.toBeNull();

    expect(
      query('.workspace')?.classList.contains('mobile-menu-open')
    ).toBe(true);
  });

  it('should close mobile menu using HTML button', () => {

    fixture.detectChanges();

    click('.mobile-menu-button');
    click('.mobile-menu-button');

    expect(component.mobileMenuOpen()).toBe(false);
    expect(query('.mobile-overlay')).toBeNull();
  });

  it('should close mobile menu using overlay', () => {

    fixture.detectChanges();

    click('.mobile-menu-button');
    click('.mobile-overlay');

    expect(component.mobileMenuOpen()).toBe(false);
    expect(query('.mobile-overlay')).toBeNull();
  });

  it('should update mobile menu accessibility state', () => {

    fixture.detectChanges();

    expect(query('.mobile-menu-button')?.getAttribute('aria-expanded'))
      .toBe('false');

    click('.mobile-menu-button');

    expect(query('.mobile-menu-button')?.getAttribute('aria-expanded'))
      .toBe('true');
  });

  it('should render mobile navigation label', () => {

    fixture.detectChanges();

    expect(query('.mobile-menu-button')?.getAttribute('aria-label'))
      .toBe('Abrir menú de navegación');
  });

  // ==========================================
  // 17. INTERFAZ DEL MENU DE USUARIO
  // ==========================================

  it('should render administrator full name', () => {

    fixture.detectChanges();

    expect(text('.user-information strong'))
      .toBe('Carlos Quispe');
  });

  it('should render administrator role', () => {

    fixture.detectChanges();

    expect(text('.user-information small'))
      .toBe('Administrador');
  });

  it('should render administrator initials', () => {

    fixture.detectChanges();

    expect(text('.user-avatar')).toBe('CQ');
  });

  it('should render default identity without session', () => {

    currentUser.set(null);

    fixture.detectChanges();

    expect(text('.user-avatar')).toBe('A');

    expect(text('.user-information strong'))
      .toBe('Administrador');
  });

  it('should update rendered identity when user changes', () => {

    fixture.detectChanges();

    currentUser.set({
      ...admin,
      firstName: 'Ana',
      lastName: 'Flores'
    });

    fixture.detectChanges();

    expect(text('.user-avatar')).toBe('AF');

    expect(text('.user-information strong'))
      .toBe('Ana Flores');
  });

  it('should not render dropdown initially', () => {

    fixture.detectChanges();

    expect(query('.user-dropdown')).toBeNull();
  });

  it('should open dropdown using account button', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    expect(component.userMenuOpen()).toBe(true);
    expect(query('.user-dropdown')).not.toBeNull();
  });

  it('should close dropdown using account button', () => {

    fixture.detectChanges();

    click('.user-menu-button');
    click('.user-menu-button');

    expect(component.userMenuOpen()).toBe(false);
    expect(query('.user-dropdown')).toBeNull();
  });

  it('should render administrative account heading', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    expect(text('.dropdown-header strong'))
      .toBe('Cuenta administrativa');
  });

  it('should render administrator email', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    expect(text('.dropdown-header span'))
      .toBe(admin.email);
  });

  it('should render empty email without session', () => {

    currentUser.set(null);

    fixture.detectChanges();

    click('.user-menu-button');

    expect(text('.dropdown-header span')).toBe('');
  });

  it('should update email when session changes', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    currentUser.set({
      ...admin,
      email: 'nuevo@jobi.test'
    });

    fixture.detectChanges();

    expect(text('.dropdown-header span'))
      .toBe('nuevo@jobi.test');
  });

  it('should update user menu accessibility state', () => {

    fixture.detectChanges();

    expect(query('.user-menu-button')?.getAttribute('aria-expanded'))
      .toBe('false');

    click('.user-menu-button');

    expect(query('.user-menu-button')?.getAttribute('aria-expanded'))
      .toBe('true');
  });

  it('should rotate chevron when dropdown opens', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    expect(
      query('.chevron-icon')?.classList.contains('rotated')
    ).toBe(true);
  });

  it('should restore chevron when dropdown closes', () => {

    fixture.detectChanges();

    click('.user-menu-button');
    click('.user-menu-button');

    expect(
      query('.chevron-icon')?.classList.contains('rotated')
    ).toBe(false);
  });

  it('should render account menu actions', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    expect(
      queryAll('.user-dropdown button')
        .map(item => item.textContent?.trim())
    ).toEqual([
      'Página principal',
      'Cerrar sesión'
    ]);
  });

  it('should navigate home using dropdown action', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    fixture.detectChanges();

    click('.user-menu-button');

    click('.user-dropdown .dropdown-item:not(.logout-item)');

    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(logoutMock).not.toHaveBeenCalled();
  });

  // ==========================================
  // 18. INTERFAZ DE CIERRE DE SESION
  // ==========================================

  it('should render logout confirmation component', () => {

    fixture.detectChanges();

    expect(confirmation()).toBeTruthy();
  });

  it('should request logout from sidebar button', () => {

    fixture.detectChanges();

    click('.sidebar-bottom .logout-button');

    expect(component.logoutConfirmationOpen()).toBe(true);
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('should request logout from account dropdown', () => {

    fixture.detectChanges();

    click('.user-menu-button');

    click('.user-dropdown .logout-item');

    expect(component.logoutConfirmationOpen()).toBe(true);
    expect(component.userMenuOpen()).toBe(false);
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('should close mobile menu when sidebar logout is clicked', () => {

    fixture.detectChanges();

    click('.mobile-menu-button');

    click('.sidebar-bottom .logout-button');

    expect(component.mobileMenuOpen()).toBe(false);
    expect(component.logoutConfirmationOpen()).toBe(true);
  });

  it('should handle cancelled output from confirmation component', () => {

    fixture.detectChanges();

    component.requestLogout();

    fixture.detectChanges();

    confirmation().cancelled.emit();

    fixture.detectChanges();

    expect(component.logoutConfirmationOpen()).toBe(false);
    expect(logoutMock).not.toHaveBeenCalled();
    expect(component.user()).toEqual(admin);
  });

  it('should handle confirmed output from confirmation component', () => {

    const navigate = vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    fixture.detectChanges();

    component.requestLogout();

    fixture.detectChanges();

    confirmation().confirmed.emit();

    fixture.detectChanges();

    expect(component.logoutConfirmationOpen()).toBe(false);
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(component.user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  // ==========================================
  // 19. ESTABILIDAD DEL LAYOUT
  // ==========================================

  it('should preserve navigation after repeated rendering', () => {

    fixture.detectChanges();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(queryAll('.sidebar-nav a.nav-item'))
      .toHaveLength(6);
  });

  it('should preserve menu configuration after toggling menus', () => {

    component.toggleSidebar();
    component.toggleMobileMenu();
    component.toggleUserMenu();
    component.closeMenus();

    expect(component.menuItems).toEqual(menuItems);
  });

  it('should not logout during normal menu interaction', () => {

    fixture.detectChanges();

    click('.sidebar-toggle');
    click('.mobile-menu-button');
    click('.user-menu-button');

    component.closeMenus();

    expect(logoutMock).not.toHaveBeenCalled();
    expect(component.user()).toEqual(admin);
  });

});