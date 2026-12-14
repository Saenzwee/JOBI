import {
  ComponentFixture,
  TestBed
} from '@angular/core/testing';

import { Component } from '@angular/core';

import {
  provideRouter,
  Router,
  RouterLink
} from '@angular/router';

import { By } from '@angular/platform-browser';

import {
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { AdminDashboard } from './dashboard';

@Component({
  standalone: true,
  template: ''
})
class TestDestination {}

describe('AdminDashboard', () => {

  let fixture: ComponentFixture<AdminDashboard>;
  let component: AdminDashboard;
  let router: Router;

  const expectedShortcuts = [
    {
      title: 'Usuarios',
      description: 'Consulta cuentas, roles y estado de acceso.',
      route: '/admin/users',
      icon: 'users'
    },
    {
      title: 'Empleadores',
      description: 'Revisa perfiles y datos de identificación registrados.',
      route: '/admin/employers',
      icon: 'employers'
    },
    {
      title: 'Ofertas laborales',
      description: 'Busca ofertas y consulta sus datos de publicación.',
      route: '/admin/job-offers',
      icon: 'offers'
    },
    {
      title: 'Postulaciones',
      description: 'Supervisa trabajadores, ofertas y estados.',
      route: '/admin/applications',
      icon: 'applications'
    },
    {
      title: 'Contratos',
      description: 'Consulta condiciones y gestiona transiciones permitidas.',
      route: '/admin/contracts',
      icon: 'contracts'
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

    return Array.from(
      root.querySelectorAll<T>(selector)
    );
  }

  function text(selector: string): string {

    return query(selector)?.textContent?.trim() ?? '';
  }

  function cards(): HTMLAnchorElement[] {

    return queryAll<HTMLAnchorElement>(
      'a.admin-shortcut'
    );
  }

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        provideRouter(
          expectedShortcuts.map(item => ({
            path: item.route.substring(1),
            component: TestDestination
          }))
        )
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboard);

    component = fixture.componentInstance;

    router = TestBed.inject(Router);
  });

  // ==========================================
  // 1. INICIALIZACION
  // ==========================================

  it('should create dashboard component', () => {

    expect(component).toBeTruthy();
  });

  it('should initialize shortcuts', () => {

    expect(component.shortcuts).toBeDefined();

    expect(Array.isArray(component.shortcuts)).toBe(true);
  });

  it('should contain five administrative modules', () => {

    expect(component.shortcuts).toHaveLength(5);
  });

  it('should contain expected shortcut configuration', () => {

    expect(component.shortcuts).toEqual(expectedShortcuts);
  });

  // ==========================================
  // 2. CONFIGURACION DE MODULOS
  // ==========================================

  it.each(expectedShortcuts)(
    'should configure title $title',
    expected => {

      const shortcut = component.shortcuts.find(
        item => item.route === expected.route
      );

      expect(shortcut?.title).toBe(expected.title);
    }
  );

  it.each(expectedShortcuts)(
    'should configure description for $title',
    expected => {

      const shortcut = component.shortcuts.find(
        item => item.route === expected.route
      );

      expect(shortcut?.description)
        .toBe(expected.description);
    }
  );

  it.each(expectedShortcuts)(
    'should configure route $route',
    expected => {

      const shortcut = component.shortcuts.find(
        item => item.title === expected.title
      );

      expect(shortcut?.route).toBe(expected.route);
    }
  );

  it.each(expectedShortcuts)(
    'should configure icon $icon',
    expected => {

      const shortcut = component.shortcuts.find(
        item => item.route === expected.route
      );

      expect(shortcut?.icon).toBe(expected.icon);
    }
  );

  // ==========================================
  // 3. INTEGRIDAD DE CONFIGURACION
  // ==========================================

  it('should not contain duplicate routes', () => {

    const routes = component.shortcuts.map(
      item => item.route
    );

    expect(new Set(routes).size).toBe(routes.length);
  });

  it('should not contain duplicate titles', () => {

    const titles = component.shortcuts.map(
      item => item.title
    );

    expect(new Set(titles).size).toBe(titles.length);
  });

  it('should not contain duplicate icons', () => {

    const icons = component.shortcuts.map(
      item => item.icon
    );

    expect(new Set(icons).size).toBe(icons.length);
  });

  it('should contain only administrative routes', () => {

    expect(
      component.shortcuts.every(
        item => item.route.startsWith('/admin/')
      )
    ).toBe(true);
  });

  it('should not contain empty titles', () => {

    expect(
      component.shortcuts.every(
        item => item.title.trim().length > 0
      )
    ).toBe(true);
  });

  it('should not contain empty descriptions', () => {

    expect(
      component.shortcuts.every(
        item => item.description.trim().length > 0
      )
    ).toBe(true);
  });

  it('should not contain empty icons', () => {

    expect(
      component.shortcuts.every(
        item => item.icon.trim().length > 0
      )
    ).toBe(true);
  });

  it('should preserve administrative module order', () => {

    expect(
      component.shortcuts.map(item => item.title)
    ).toEqual([
      'Usuarios',
      'Empleadores',
      'Ofertas laborales',
      'Postulaciones',
      'Contratos'
    ]);
  });

  // ==========================================
  // 4. ENCABEZADO DEL DASHBOARD
  // ==========================================

  it('should render dashboard heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Panel administrativo');
  });

  it('should render JOBI administration label', () => {

    fixture.detectChanges();

    expect(text('.page-eyebrow'))
      .toBe('ADMINISTRACIÓN DE JOBI');
  });

  it('should render dashboard description', () => {

    fixture.detectChanges();

    expect(text('.page-heading p')).toBe(
      'Gestiona y supervisa los recursos de la plataforma.'
    );
  });

  it('should render page container', () => {

    fixture.detectChanges();

    expect(query('section.employer-page'))
      .not.toBeNull();
  });

  it('should render page header', () => {

    fixture.detectChanges();

    expect(query('header.page-heading'))
      .not.toBeNull();
  });

  it('should render one main heading', () => {

    fixture.detectChanges();

    expect(queryAll('h1')).toHaveLength(1);
  });

  // ==========================================
  // 5. TARJETAS ADMINISTRATIVAS
  // ==========================================

  it('should render administrative overview grid', () => {

    fixture.detectChanges();

    expect(query('.admin-overview-grid'))
      .not.toBeNull();
  });

  it('should render five shortcut cards', () => {

    fixture.detectChanges();

    expect(cards()).toHaveLength(5);
  });

  it('should render cards inside overview grid', () => {

    fixture.detectChanges();

    expect(
      queryAll('.admin-overview-grid .admin-shortcut')
    ).toHaveLength(5);
  });

  it.each(expectedShortcuts)(
    'should render card title $title',
    expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(card).toBeDefined();

      expect(
        card?.querySelector('strong')?.textContent?.trim()
      ).toBe(expected.title);
    }
  );

  it.each(expectedShortcuts)(
    'should render card description for $title',
    expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(
        card?.querySelector('p')?.textContent?.trim()
      ).toBe(expected.description);
    }
  );

  it('should render cards in expected order', () => {

    fixture.detectChanges();

    const titles = cards().map(
      item => item.querySelector('strong')
        ?.textContent?.trim()
    );

    expect(titles).toEqual(
      expectedShortcuts.map(item => item.title)
    );
  });

  it('should render all descriptions', () => {

    fixture.detectChanges();

    const descriptions = cards().map(
      item => item.querySelector('p')
        ?.textContent?.trim()
    );

    expect(descriptions).toEqual(
      expectedShortcuts.map(item => item.description)
    );
  });

  // ==========================================
  // 6. RUTAS Y ROUTERLINK
  // ==========================================

  it('should render five RouterLink directives', () => {

    fixture.detectChanges();

    const links = fixture.debugElement.queryAll(
      By.directive(RouterLink)
    );

    expect(links).toHaveLength(5);
  });

  it.each(expectedShortcuts)(
    'should render correct href $route',
    expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(card).toBeDefined();

      expect(card?.getAttribute('href'))
        .toBe(expected.route);
    }
  );

  it.each(expectedShortcuts)(
    'should configure RouterLink for $title',
    expected => {

      fixture.detectChanges();

      const index = expectedShortcuts.findIndex(
        item => item.route === expected.route
      );

      const links = fixture.debugElement.queryAll(
        By.directive(RouterLink)
      );

      const routerLink = links[index].injector.get(
        RouterLink
      );

      expect(routerLink.urlTree).not.toBeNull();

      expect(
        router.serializeUrl(routerLink.urlTree!)
      ).toBe(expected.route);
    }
  );

  it.each(expectedShortcuts)(
    'should navigate using shortcut $title',
    async expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(card).toBeDefined();

      card!.click();

      await fixture.whenStable();

      expect(router.url).toBe(expected.route);
    }
  );

  it('should not render external shortcut links', () => {

    fixture.detectChanges();

    expect(
      cards().every(
        item => item.getAttribute('href')
          ?.startsWith('/admin/')
      )
    ).toBe(true);
  });

  // ==========================================
  // 7. ICONOS SVG
  // ==========================================

  it('should render five icon containers', () => {

    fixture.detectChanges();

    expect(
      queryAll('.admin-shortcut-icon')
    ).toHaveLength(5);
  });

  it('should render five SVG icons', () => {

    fixture.detectChanges();

    expect(
      queryAll<SVGSVGElement>('.admin-shortcut svg')
    ).toHaveLength(5);
  });

  it.each(expectedShortcuts)(
    'should render SVG icon for $title',
    expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(card?.querySelector('svg'))
        .not.toBeNull();
    }
  );

  it('should render users icon', () => {

    fixture.detectChanges();

    const svg = cards()[0].querySelector('svg')!;

    expect(svg.querySelector('circle')).not.toBeNull();

    expect(svg.querySelector('path')).not.toBeNull();
  });

  it('should render employers icon', () => {

    fixture.detectChanges();

    const svg = cards()[1].querySelector('svg')!;

    expect(svg.querySelector('rect')).not.toBeNull();

    expect(svg.querySelector('path')).not.toBeNull();
  });

  it('should render job offers icon', () => {

    fixture.detectChanges();

    const svg = cards()[2].querySelector('svg')!;

    expect(svg.querySelector('rect')).not.toBeNull();

    expect(svg.querySelector('path')).not.toBeNull();
  });

  it('should render applications icon', () => {

    fixture.detectChanges();

    const svg = cards()[3].querySelector('svg')!;

    expect(svg.querySelector('rect')).not.toBeNull();

    expect(svg.querySelector('path')).not.toBeNull();
  });

  it('should render contracts icon', () => {

    fixture.detectChanges();

    const svg = cards()[4].querySelector('svg')!;

    expect(svg.querySelector('path')).not.toBeNull();

    expect(svg.querySelector('circle')).toBeNull();

    expect(svg.querySelector('rect')).toBeNull();
  });

  it.each([
    ['viewBox', '0 0 24 24'],
    ['fill', 'none'],
    ['stroke', 'currentColor'],
    ['stroke-width', '1.7'],
    ['stroke-linecap', 'round'],
    ['stroke-linejoin', 'round']
  ])(
    'should configure SVG attribute %s',
    (attribute, expected) => {

      fixture.detectChanges();

      const icons = queryAll<SVGSVGElement>(
        '.admin-shortcut svg'
      );

      expect(icons).toHaveLength(5);

      for (const icon of icons) {

        expect(icon.getAttribute(attribute))
          .toBe(expected);
      }
    }
  );

  // ==========================================
  // 8. ACCESIBILIDAD
  // ==========================================

  it('should label administrative modules section', () => {

    fixture.detectChanges();

    const grid = query('.admin-overview-grid');

    expect(grid?.getAttribute('aria-label'))
      .toBe('Módulos administrativos');
  });

  it('should hide decorative icons from assistive technology', () => {

    fixture.detectChanges();

    const icons = queryAll('.admin-shortcut-icon');

    expect(icons).toHaveLength(5);

    for (const icon of icons) {

      expect(icon.getAttribute('aria-hidden'))
        .toBe('true');
    }
  });

  it.each(expectedShortcuts)(
    'should provide visible link text for $title',
    expected => {

      fixture.detectChanges();

      const card = cards().find(
        item => item.getAttribute('href') === expected.route
      );

      expect(card?.textContent)
        .toContain(expected.title);
    }
  );

  it('should use native anchor elements for navigation', () => {

    fixture.detectChanges();

    for (const card of cards()) {

      expect(card.tagName).toBe('A');

      expect(card.hasAttribute('href')).toBe(true);
    }
  });

  it('should allow keyboard focus on shortcut links', () => {

    fixture.detectChanges();

    for (const card of cards()) {

      expect(card.tabIndex).toBe(0);
    }
  });

  // ==========================================
  // 9. ESTABILIDAD DEL COMPONENTE
  // ==========================================

  it('should preserve shortcuts after rendering', () => {

    fixture.detectChanges();

    expect(component.shortcuts)
      .toEqual(expectedShortcuts);
  });

  it('should not duplicate cards after change detection', () => {

    fixture.detectChanges();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(cards()).toHaveLength(5);
  });

  it('should preserve routes after repeated rendering', () => {

    fixture.detectChanges();
    fixture.detectChanges();

    expect(
      cards().map(item => item.getAttribute('href'))
    ).toEqual(
      expectedShortcuts.map(item => item.route)
    );
  });

});
