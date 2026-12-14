import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AdminEmployers } from './employers';

import {
  User
} from '../../../../core/models/auth.model';

import {
  EmployerProfile
} from '../../../../core/models/employer-profile.model';

import {
  UserService
} from '../../../../core/services/user.service';

import {
  EmployerProfileService
} from '../../../../core/services/employer-profile.service';

describe('AdminEmployers', () => {

  let fixture: ComponentFixture<AdminEmployers>;
  let component: AdminEmployers;

  let getUsers: ReturnType<typeof vi.fn>;
  let getProfileByUserId: ReturnType<typeof vi.fn>;

  const employer1: User = {
    id: 1,
    firstName: 'José Carlos',
    lastName: 'Quispe',
    email: 'jose@example.com',
    phone: '912345678',
    active: true,
    registeredAt: '2026-12-14T10:00:00',
    roles: ['EMPLEADOR']
  };

  const employer2: User = {
    ...employer1,
    id: 2,
    firstName: 'María',
    lastName: 'Huamán',
    email: 'maria@example.com'
  };

  const employer3: User = {
    ...employer1,
    id: 3,
    firstName: 'Luis',
    lastName: 'Torres',
    email: 'luis@example.com'
  };

  const employer4: User = {
    ...employer1,
    id: 4,
    firstName: 'Ana',
    lastName: 'Flores',
    email: 'ana@example.com'
  };

  const worker: User = {
    ...employer1,
    id: 5,
    firstName: 'Pedro',
    email: 'pedro@example.com',
    roles: ['TRABAJADOR']
  };

  const admin: User = {
    ...employer1,
    id: 6,
    firstName: 'Administrador',
    email: 'admin@example.com',
    roles: ['ADMIN']
  };

  const company: EmployerProfile = {
    id: 10,
    userId: 1,
    employerType: 'EMPRESA',
    companyName: 'Tecnología Apurímac',
    ruc: '20123456789',
    description: 'Desarrollo de software',
    address: 'Av. Principal 123',
    location: 'Abancay',
    updatedAt: '2026-12-14T10:00:00'
  };

  const natural: EmployerProfile = {
    ...company,
    id: 20,
    userId: 2,
    employerType: 'PERSONA_NATURAL',
    companyName: null,
    ruc: null,
    address: null,
    description: null,
    location: 'Andahuaylas'
  };

  const business: EmployerProfile = {
    ...company,
    id: 30,
    userId: 3,
    employerType: 'EMPRENDEDOR',
    companyName: 'Servicios Andinos',
    ruc: '20987654321',
    location: 'Tamburco',
    address: 'Av. Los Andes 456',
    description: 'Servicios generales'
  };

  const record1 = {
    user: employer1,
    profile: company
  };

  const record2 = {
    user: employer2,
    profile: natural
  };

  const record3 = {
    user: employer3,
    profile: business
  };

  const record4 = {
    user: employer4,
    profile: null
  };

  const records = [
    record1,
    record2,
    record3,
    record4
  ];

  const users = [
    employer1,
    employer2,
    employer3,
    employer4,
    worker,
    admin
  ];

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({ status })
    );
  }

  function query<T extends HTMLElement = HTMLElement>(
    selector: string
  ): T | null {

    const root = fixture.nativeElement as HTMLElement;

    return root.querySelector<T>(selector);
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function rows(): HTMLTableRowElement[] {

    const root = fixture.nativeElement as HTMLElement;

    return Array.from(
      root.querySelectorAll<HTMLTableRowElement>('tbody tr')
    );
  }

  function button(label: string): HTMLButtonElement {

    const root = fixture.nativeElement as HTMLElement;

    const result = Array.from(
      root.querySelectorAll<HTMLButtonElement>('button')
    ).find(item => item.textContent?.trim() === label);

    if (!result) {
      throw new Error(`Boton no encontrado: ${label}`);
    }

    return result;
  }

  function filteredIds(): number[] {

    return component.filteredEmployers().map(
      record => record.user.id
    );
  }

  beforeEach(async () => {

    getUsers = vi.fn().mockReturnValue(of(users));

    getProfileByUserId = vi.fn().mockImplementation(
      (id: number) => {

        switch (id) {

          case 1:
            return of(company);

          case 2:
            return of(natural);

          case 3:
            return of(business);

          default:
            return httpError(404);
        }
      }
    );

    await TestBed.configureTestingModule({
      imports: [AdminEmployers],
      providers: [
        {
          provide: UserService,
          useValue: {
            getUsers
          }
        },
        {
          provide: EmployerProfileService,
          useValue: {
            getProfileByUserId
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminEmployers);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize empty employers', () => {

    expect(component.employers()).toEqual([]);
    expect(component.filteredEmployers()).toEqual([]);
    expect(component.employerTypes()).toEqual([]);
  });

  it('should initialize loading state', () => {

    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
  });

  it('should initialize default filters', () => {

    expect(component.searchText()).toBe('');
    expect(component.employerTypeFilter()).toBe('TODOS');
  });

  it('should initialize selected employer', () => {
    expect(component.selectedEmployer()).toBeNull();
  });

  // ==========================================
  // 2. CARGA DE EMPLEADORES
  // ==========================================

  it('should load employers on initialization', () => {

    const load = vi.spyOn(component, 'loadEmployers');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(getUsers).toHaveBeenCalledTimes(1);
  });

  it('should load employer records', () => {

    component.loadEmployers();

    expect(component.employers()).toEqual(records);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should exclude workers and administrators', () => {

    component.loadEmployers();

    expect(filteredIds()).toEqual([1, 2, 3, 4]);

    expect(getProfileByUserId)
      .not.toHaveBeenCalledWith(5);

    expect(getProfileByUserId)
      .not.toHaveBeenCalledWith(6);
  });

  it('should request each employer profile', () => {

    component.loadEmployers();

    expect(getProfileByUserId)
      .toHaveBeenCalledTimes(4);

    for (const id of [1, 2, 3, 4]) {

      expect(getProfileByUserId)
        .toHaveBeenCalledWith(id);
    }
  });

  it('should preserve original employer order', () => {

    component.loadEmployers();

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should associate profile with correct user', () => {

    component.loadEmployers();

    expect(component.employers()[0]).toEqual(record1);
    expect(component.employers()[1]).toEqual(record2);
    expect(component.employers()[2]).toEqual(record3);
  });

  it('should include employer without registered profile', () => {

    component.loadEmployers();

    expect(component.employers()[3]).toEqual(record4);
    expect(component.employers()[3].profile).toBeNull();
  });

  it('should handle empty user list', () => {

    getUsers.mockReturnValue(of([]));

    component.loadEmployers();

    expect(component.employers()).toEqual([]);
    expect(component.loading()).toBe(false);
    expect(getProfileByUserId).not.toHaveBeenCalled();
  });

  it('should handle users without employer role', () => {

    getUsers.mockReturnValue(of([worker, admin]));

    component.loadEmployers();

    expect(component.employers()).toEqual([]);
    expect(getProfileByUserId).not.toHaveBeenCalled();
  });

  it('should handle user with multiple roles', () => {

    const multiRole: User = {
      ...employer1,
      roles: ['TRABAJADOR', 'EMPLEADOR']
    };

    getUsers.mockReturnValue(of([multiRole]));

    component.loadEmployers();

    expect(component.employers()).toEqual([
      {
        user: multiRole,
        profile: company
      }
    ]);
  });

  it('should handle inactive employer account', () => {

    const inactive: User = {
      ...employer1,
      active: false
    };

    getUsers.mockReturnValue(of([inactive]));

    component.loadEmployers();

    expect(component.employers()).toEqual([
      {
        user: inactive,
        profile: company
      }
    ]);
  });

  it('should clear previous loading error', () => {

    component.error.set('Error anterior');

    component.loadEmployers();

    expect(component.error()).toBe('');
  });

  it('should replace previous records after refresh', () => {

    component.employers.set(records);

    getUsers.mockReturnValue(of([employer1]));

    component.loadEmployers();

    expect(component.employers()).toEqual([record1]);
  });

  it('should remain loading while users request is pending', () => {

    const response = new Subject<User[]>();

    getUsers.mockReturnValue(response);

    component.loading.set(false);

    component.loadEmployers();

    expect(component.loading()).toBe(true);
    expect(getProfileByUserId).not.toHaveBeenCalled();

    response.next([employer1]);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.employers()).toEqual([record1]);
  });

  // ==========================================
  // 3. CONSULTAS SIMULTANEAS
  // ==========================================

  it('should wait for all employer profiles', () => {

    const first = new Subject<EmployerProfile>();
    const second = new Subject<EmployerProfile>();

    getUsers.mockReturnValue(
      of([employer1, employer2])
    );

    getProfileByUserId.mockImplementation(
      (id: number) => id === 1 ? first : second
    );

    component.loadEmployers();

    expect(component.loading()).toBe(true);

    first.next(company);
    first.complete();

    expect(component.loading()).toBe(true);
    expect(component.employers()).toEqual([]);

    second.next(natural);
    second.complete();

    expect(component.loading()).toBe(false);

    expect(component.employers()).toEqual([
      record1,
      record2
    ]);
  });

  it('should preserve order when profiles finish differently', () => {

    const first = new Subject<EmployerProfile>();
    const second = new Subject<EmployerProfile>();

    getUsers.mockReturnValue(
      of([employer1, employer2])
    );

    getProfileByUserId.mockImplementation(
      (id: number) => id === 1 ? first : second
    );

    component.loadEmployers();

    second.next(natural);
    second.complete();

    expect(component.loading()).toBe(true);

    first.next(company);
    first.complete();

    expect(component.employers()).toEqual([
      record1,
      record2
    ]);
  });

  it('should handle missing profile during parallel requests', () => {

    const first = new Subject<EmployerProfile>();
    const second = new Subject<EmployerProfile>();

    getUsers.mockReturnValue(
      of([employer1, employer2])
    );

    getProfileByUserId.mockImplementation(
      (id: number) => id === 1 ? first : second
    );

    component.loadEmployers();

    first.next(company);
    first.complete();

    second.error(
      new HttpErrorResponse({ status: 404 })
    );

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');

    expect(component.employers()).toEqual([
      record1,
      {
        user: employer2,
        profile: null
      }
    ]);
  });

  it('should handle all employers without profiles', () => {

    getProfileByUserId.mockReturnValue(httpError(404));

    component.loadEmployers();

    expect(component.employers()).toHaveLength(4);

    expect(
      component.employers().every(
        record => record.profile === null
      )
    ).toBe(true);

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);
  });

  // ==========================================
  // 4. ERRORES DEL SERVICIO DE USUARIOS
  // ==========================================

  it('should handle forbidden user listing', () => {

    getUsers.mockReturnValue(httpError(403));

    component.loadEmployers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar los perfiles de empleadores.'
    );

    expect(getProfileByUserId).not.toHaveBeenCalled();
  });

  it.each([0, 400, 401, 404, 409, 422, 500, 503])(
    'should handle user listing error %i',
    status => {

      getUsers.mockReturnValue(httpError(status));

      component.loadEmployers();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar los perfiles de empleadores.'
      );

      expect(getProfileByUserId).not.toHaveBeenCalled();
    }
  );

  it('should handle unexpected user listing error', () => {

    getUsers.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.loadEmployers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar los perfiles de empleadores.'
    );
  });

  it('should preserve existing records after failed refresh', () => {

    component.employers.set(records);

    getUsers.mockReturnValue(httpError(500));

    component.loadEmployers();

    expect(component.employers()).toEqual(records);
    expect(component.error()).not.toBe('');
  });

  it('should recover after user listing failure', () => {

    getUsers
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(users));

    component.loadEmployers();

    expect(component.error()).not.toBe('');

    component.loadEmployers();

    expect(component.error()).toBe('');
    expect(component.employers()).toEqual(records);
    expect(component.loading()).toBe(false);
  });

  // ==========================================
  // 5. ERRORES DEL SERVICIO DE PERFILES
  // ==========================================

  it('should handle missing employer profile', () => {

    getUsers.mockReturnValue(of([employer1]));

    getProfileByUserId.mockReturnValue(httpError(404));

    component.loadEmployers();

    expect(component.employers()).toEqual([
      {
        user: employer1,
        profile: null
      }
    ]);

    expect(component.error()).toBe('');
    expect(component.loading()).toBe(false);
  });

  it('should handle forbidden profile request', () => {

    getUsers.mockReturnValue(of([employer1]));

    getProfileByUserId.mockReturnValue(httpError(403));

    component.loadEmployers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar los perfiles de empleadores.'
    );
  });

  it.each([0, 400, 401, 409, 422, 500, 503])(
    'should handle employer profile error %i',
    status => {

      getUsers.mockReturnValue(of([employer1]));

      getProfileByUserId.mockReturnValue(
        httpError(status)
      );

      component.loadEmployers();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar los perfiles de empleadores.'
      );
    }
  );

  it('should handle unexpected profile error', () => {

    getUsers.mockReturnValue(of([employer1]));

    getProfileByUserId.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.loadEmployers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar los perfiles de empleadores.'
    );
  });

  it('should handle failure in one of several profiles', () => {

    getUsers.mockReturnValue(
      of([employer1, employer2])
    );

    getProfileByUserId.mockImplementation(
      (id: number) =>
        id === 1 ? of(company) : httpError(500)
    );

    component.loadEmployers();

    expect(component.employers()).toEqual([]);
    expect(component.loading()).toBe(false);
    expect(component.error()).not.toBe('');
  });

  it('should recover after employer profile failure', () => {

    getUsers.mockReturnValue(of([employer1]));

    getProfileByUserId
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(company));

    component.loadEmployers();

    expect(component.error()).not.toBe('');

    component.loadEmployers();

    expect(component.error()).toBe('');
    expect(component.employers()).toEqual([record1]);
  });

  // ==========================================
  // 6. TIPOS DE EMPLEADORES
  // ==========================================

  it('should return registered employer types', () => {

    component.employers.set(records);

    expect(component.employerTypes()).toEqual([
      'EMPRESA',
      'PERSONA_NATURAL',
      'EMPRENDEDOR'
    ]);
  });

  it('should return unique employer types', () => {

    component.employers.set([
      record1,
      {
        user: employer2,
        profile: {
          ...company,
          userId: 2
        }
      },
      record3
    ]);

    expect(component.employerTypes()).toEqual([
      'EMPRESA',
      'EMPRENDEDOR'
    ]);
  });

  it('should exclude employers without profiles', () => {

    component.employers.set([record4]);

    expect(component.employerTypes()).toEqual([]);
  });

  it('should exclude empty employer type', () => {

    component.employers.set([
      record1,
      {
        user: employer2,
        profile: {
          ...natural,
          employerType: ''
        }
      }
    ]);

    expect(component.employerTypes()).toEqual([
      'EMPRESA'
    ]);
  });

  it('should recalculate employer types', () => {

    component.employers.set(records);

    expect(component.employerTypes()).toHaveLength(3);

    component.employers.set([record2]);

    expect(component.employerTypes()).toEqual([
      'PERSONA_NATURAL'
    ]);
  });

  it('should clear employer types after empty list', () => {

    component.employers.set(records);

    expect(component.employerTypes()).toHaveLength(3);

    component.employers.set([]);

    expect(component.employerTypes()).toEqual([]);
  });

  // ==========================================
  // 7. BUSQUEDA DE EMPLEADORES
  // ==========================================

  it.each([
    'José',
    'Jose',
    'JOSE',
    '  jose  ',
    'Carlos',
    'Quispe',
    'José Carlos Quispe',
    'jose@example.com',
    'JOSE@EXAMPLE.COM',
    'Tecnología Apurímac',
    'tecnologia apurimac',
    'APURIMAC',
    '20123456789',
    '201234',
    'Abancay',
    'abancay'
  ])(
    'should find company employer using %s',
    search => {

      component.employers.set(records);

      component.setSearchText(search);

      expect(component.searchText()).toBe(search);
      expect(filteredIds()).toEqual([1]);
    }
  );

  it.each([
    'María',
    'Maria',
    'MARIA',
    'Huamán',
    'huaman',
    'María Huamán',
    'maria@example.com',
    'Andahuaylas',
    'andahuaylas',
    'anda'
  ])(
    'should find natural employer using %s',
    search => {

      component.employers.set(records);

      component.setSearchText(search);

      expect(filteredIds()).toEqual([2]);
    }
  );

  it.each([
    'Luis',
    'Torres',
    'Luis Torres',
    'luis@example.com',
    'Servicios Andinos',
    'servicios andinos',
    '20987654321',
    'Tamburco',
    'tamburco'
  ])(
    'should find entrepreneur using %s',
    search => {

      component.employers.set(records);

      component.setSearchText(search);

      expect(filteredIds()).toEqual([3]);
    }
  );

  it.each([
    'Ana',
    'Flores',
    'Ana Flores',
    'ana@example.com'
  ])(
    'should find employer without profile using %s',
    search => {

      component.employers.set(records);

      component.setSearchText(search);

      expect(filteredIds()).toEqual([4]);
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should return all employers for blank search %s',
    search => {

      component.employers.set(records);

      component.setSearchText(search);

      expect(filteredIds()).toEqual([1, 2, 3, 4]);
    }
  );

  it('should return no employers for unmatched search', () => {

    component.employers.set(records);

    component.setSearchText('Inexistente');

    expect(component.filteredEmployers()).toEqual([]);
  });

  it('should match multiple employers by email domain', () => {

    component.employers.set(records);

    component.setSearchText('example.com');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should not search employer description', () => {

    component.employers.set(records);

    component.setSearchText('Desarrollo de software');

    expect(filteredIds()).toEqual([]);
  });

  it('should not search employer address', () => {

    component.employers.set(records);

    component.setSearchText('Av. Principal 123');

    expect(filteredIds()).toEqual([]);
  });

  it('should not search employer phone', () => {

    component.employers.set(records);

    component.setSearchText('912345678');

    expect(filteredIds()).toEqual([]);
  });

  it('should search without additional backend requests', () => {

    component.employers.set(records);

    component.setSearchText('Jose');

    expect(filteredIds()).toEqual([1]);

    expect(getUsers).not.toHaveBeenCalled();

    expect(getProfileByUserId).not.toHaveBeenCalled();
  });

  // ==========================================
  // 8. FILTRO POR TIPO
  // ==========================================

  it.each([
    ['TODOS', [1, 2, 3, 4]],
    ['EMPRESA', [1]],
    ['PERSONA_NATURAL', [2]],
    ['EMPRENDEDOR', [3]],
    ['INEXISTENTE', []],
    ['empresa', []],
    [' EMPRESA ', []],
    ['', []]
  ] as const)(
    'should filter employer type %s',
    (type, expected) => {

      component.employers.set(records);

      component.setEmployerTypeFilter(type);

      expect(component.employerTypeFilter()).toBe(type);
      expect(filteredIds()).toEqual(expected);
    }
  );

  it('should restore all employer types', () => {

    component.employers.set(records);

    component.setEmployerTypeFilter('EMPRESA');

    expect(filteredIds()).toEqual([1]);

    component.setEmployerTypeFilter('TODOS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should exclude missing profiles from type filter', () => {

    component.employers.set([record4]);

    component.setEmployerTypeFilter('EMPRESA');

    expect(filteredIds()).toEqual([]);
  });

  it('should preserve original records when filtering', () => {

    component.employers.set(records);

    component.setEmployerTypeFilter('EMPRESA');

    expect(filteredIds()).toEqual([1]);
    expect(component.employers()).toEqual(records);
  });

  // ==========================================
  // 9. FILTROS COMBINADOS
  // ==========================================

  it.each([
    ['Jose', 'EMPRESA', [1]],
    ['Maria', 'PERSONA_NATURAL', [2]],
    ['Luis', 'EMPRENDEDOR', [3]],
    ['Ana', 'TODOS', [4]],
    ['Jose', 'PERSONA_NATURAL', []],
    ['Maria', 'EMPRESA', []],
    ['Ana', 'EMPRESA', []],
    ['Inexistente', 'TODOS', []],
    ['example.com', 'EMPRESA', [1]],
    ['example.com', 'PERSONA_NATURAL', [2]]
  ] as const)(
    'should combine search %s and type %s',
    (search, type, expected) => {

      component.employers.set(records);

      component.setSearchText(search);
      component.setEmployerTypeFilter(type);

      expect(filteredIds()).toEqual(expected);
    }
  );

  it('should restore records after clearing filters', () => {

    component.employers.set(records);

    component.setSearchText('Jose');
    component.setEmployerTypeFilter('EMPRESA');

    expect(filteredIds()).toEqual([1]);

    component.setSearchText('');
    component.setEmployerTypeFilter('TODOS');

    expect(filteredIds()).toEqual([1, 2, 3, 4]);
  });

  it('should recalculate filtered records after refresh', () => {

    component.employers.set(records);

    component.setEmployerTypeFilter('EMPRESA');

    expect(filteredIds()).toEqual([1]);

    component.employers.set([record2, record3]);

    expect(filteredIds()).toEqual([]);
  });

  // ==========================================
  // 10. FORMATO DE NOMBRES
  // ==========================================

  it('should return registered company name', () => {

    expect(component.getEmployerName(record1))
      .toBe('Tecnología Apurímac');
  });

  it('should return natural employer full name', () => {

    expect(component.getEmployerName(record2))
      .toBe('María Huamán');
  });

  it('should return entrepreneur business name', () => {

    expect(component.getEmployerName(record3))
      .toBe('Servicios Andinos');
  });

  it('should return full name without profile', () => {

    expect(component.getEmployerName(record4))
      .toBe('Ana Flores');
  });

  it.each([null, ''])(
    'should use full name for missing company name %s',
    companyName => {

      const record = {
        user: employer1,
        profile: {
          ...company,
          companyName
        }
      };

      expect(component.getEmployerName(record))
        .toBe('José Carlos Quispe');
    }
  );

  // ==========================================
  // 11. FORMATO DE TIPOS
  // ==========================================

  it.each([null, undefined, ''])(
    'should format missing employer type %s',
    type => {

      expect(component.formatEmployerType(type))
        .toBe('Sin perfil registrado');
    }
  );

  it.each([
    'PERSONA_NATURAL',
    'persona_natural',
    'Persona natural',
    'NATURAL',
    'natural',
    '  PERSONA_NATURAL  '
  ])(
    'should format natural employer type %s',
    type => {

      expect(component.formatEmployerType(type))
        .toBe('Persona natural');
    }
  );

  it.each([
    'EMPRESA',
    'empresa',
    'Empresa',
    '  EMPRESA  ',
    'EMPRESA_PRIVADA'
  ])(
    'should format company employer type %s',
    type => {

      expect(component.formatEmployerType(type))
        .toBe('Empresa');
    }
  );

  it.each([
    'EMPRENDEDOR',
    'NEGOCIO',
    'PARTICULAR',
    'INDEPENDIENTE',
    'Otro',
    '   '
  ])(
    'should preserve other registered employer type %s',
    type => {

      expect(component.formatEmployerType(type))
        .toBe(type);
    }
  );

  // ==========================================
  // 12. INTERFAZ DEL LISTADO
  // ==========================================

  it('should render administration heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Empleadores');

    expect(text('.page-eyebrow'))
      .toBe('ADMINISTRACIÓN');
  });

  it('should render verification limitation note', () => {

    fixture.detectChanges();

    expect(text('[role="note"]')).toContain(
      'El backend no registra documentos ni un estado de verificación.'
    );
  });

  it('should render employer records table', () => {

    fixture.detectChanges();

    expect(rows()).toHaveLength(4);
  });

  it('should render company employer information', () => {

    fixture.detectChanges();

    const content = rows()[0].textContent;

    expect(content).toContain(company.companyName);
    expect(content).toContain(employer1.email);
    expect(content).toContain('Empresa');
    expect(content).toContain(company.ruc);
    expect(content).toContain(company.location);
  });

  it('should render natural employer information', () => {

    fixture.detectChanges();

    const content = rows()[1].textContent;

    expect(content).toContain('María Huamán');
    expect(content).toContain(employer2.email);
    expect(content).toContain('Persona natural');
    expect(content).toContain('No registrado');
    expect(content).toContain('Andahuaylas');
  });

  it('should render entrepreneur information', () => {

    fixture.detectChanges();

    const content = rows()[2].textContent;

    expect(content).toContain('Servicios Andinos');
    expect(content).toContain('EMPRENDEDOR');
    expect(content).toContain('Tamburco');
  });

  it('should render employer without profile', () => {

    fixture.detectChanges();

    const content = rows()[3].textContent;

    expect(content).toContain('Ana Flores');
    expect(content).toContain('Sin perfil registrado');
    expect(content).toContain('No registrado');
    expect(content).toContain('No registrada');
  });

  it('should render verification as unavailable', () => {

    fixture.detectChanges();

    for (const row of rows()) {

      expect(
        row.querySelector('.admin-state')
          ?.textContent?.trim()
      ).toBe('No disponible');
    }
  });

  it('should render consultation actions only', () => {

    fixture.detectChanges();

    for (const row of rows()) {

      const actions = Array.from(
        row.querySelectorAll('button')
      ).map(item => item.textContent?.trim());

      expect(actions).toEqual(['Consultar perfil']);
    }
  });

  it('should render loading state', () => {

    const response = new Subject<User[]>();

    getUsers.mockReturnValue(response);

    fixture.detectChanges();

    expect(query('.spinner')).not.toBeNull();

    expect(text('.empty-state'))
      .toContain('Cargando empleadores...');

    expect(button('Actualizar').disabled).toBe(true);

    response.next(users);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();

    expect(button('Actualizar').disabled).toBe(false);

    expect(rows()).toHaveLength(4);
  });

  it('should render empty employer list', () => {

    getUsers.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay empleadores para mostrar');

    expect(query('table')).toBeNull();
  });

  it('should render forbidden error alert', () => {

    getUsers.mockReturnValue(httpError(403));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No tienes permiso para consultar los perfiles de empleadores.'
    );
  });

  it('should render generic error alert', () => {

    getUsers.mockReturnValue(httpError(500));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No se pudieron cargar los perfiles de empleadores.'
    );
  });

  it('should refresh employers using HTML button', () => {

    fixture.detectChanges();

    button('Actualizar').click();

    expect(getUsers).toHaveBeenCalledTimes(2);

    expect(getProfileByUserId)
      .toHaveBeenCalledTimes(8);
  });

  // ==========================================
  // 13. FILTROS DESDE HTML
  // ==========================================

  it('should render unique employer type options', () => {

    fixture.detectChanges();

    const select = query<HTMLSelectElement>(
      'select[aria-label="Filtrar por tipo"]'
    )!;

    expect(
      Array.from(select.options).map(
        option => option.value
      )
    ).toEqual([
      'TODOS',
      'EMPRESA',
      'PERSONA_NATURAL',
      'EMPRENDEDOR'
    ]);
  });

  it('should render formatted employer type labels', () => {

    fixture.detectChanges();

    const select = query<HTMLSelectElement>(
      'select[aria-label="Filtrar por tipo"]'
    )!;

    expect(
      Array.from(select.options).map(
        option => option.textContent?.trim()
      )
    ).toEqual([
      'Todos los tipos',
      'Empresa',
      'Persona natural',
      'EMPRENDEDOR'
    ]);
  });

  it.each([
    ['Jose', [1]],
    ['Maria', [2]],
    ['Servicios Andinos', [3]],
    ['Ana', [4]],
    ['20123456789', [1]],
    ['Tamburco', [3]],
    ['example.com', [1, 2, 3, 4]],
    ['Inexistente', []],
    ['', [1, 2, 3, 4]]
  ] as const)(
    'should filter employers using search input %s',
    (value, expected) => {

      fixture.detectChanges();

      const input = query<HTMLInputElement>(
        'input[aria-label="Buscar empleador"]'
      )!;

      input.value = value;

      input.dispatchEvent(
        new Event('input', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.searchText()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it.each([
    ['TODOS', [1, 2, 3, 4]],
    ['EMPRESA', [1]],
    ['PERSONA_NATURAL', [2]],
    ['EMPRENDEDOR', [3]]
  ] as const)(
    'should filter employers using type select %s',
    (value, expected) => {

      fixture.detectChanges();

      const select = query<HTMLSelectElement>(
        'select[aria-label="Filtrar por tipo"]'
      )!;

      select.value = value;

      select.dispatchEvent(
        new Event('change', { bubbles: true })
      );

      fixture.detectChanges();

      expect(component.employerTypeFilter()).toBe(value);
      expect(filteredIds()).toEqual(expected);
      expect(rows()).toHaveLength(expected.length);
    }
  );

  it('should render empty state after unmatched search', () => {

    fixture.detectChanges();

    component.setSearchText('Inexistente');

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay empleadores para mostrar');
  });

  // ==========================================
  // 14. MODAL DE CONSULTA
  // ==========================================

  it('should open employer profile from HTML', () => {

    fixture.detectChanges();

    button('Consultar perfil').click();

    fixture.detectChanges();

    expect(component.selectedEmployer()).toEqual(record1);

    expect(query('.modal-card')).not.toBeNull();

    expect(text('#admin-employer-title'))
      .toBe('Perfil del empleador');
  });

  it.each([0, 1, 2, 3])(
    'should consult correct employer from row %i',
    index => {

      fixture.detectChanges();

      rows()[index].querySelector('button')?.click();

      fixture.detectChanges();

      expect(component.selectedEmployer())
        .toEqual(records[index]);

      expect(query('.modal-card')).not.toBeNull();
    }
  );

  it('should consult loaded profile without new requests', () => {

    fixture.detectChanges();

    button('Consultar perfil').click();

    fixture.detectChanges();

    expect(getUsers).toHaveBeenCalledTimes(1);

    expect(getProfileByUserId)
      .toHaveBeenCalledTimes(4);
  });

  it('should render complete company profile', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    const detail = text('.detail-grid');

    expect(detail).toContain('Empresa');
    expect(detail).toContain(employer1.email);
    expect(detail).toContain(company.ruc);
    expect(detail).toContain(company.address);
    expect(detail).toContain(company.location);
    expect(detail).toContain(company.description);
  });

  it('should render employer name in modal heading', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    expect(text('.modal-heading p'))
      .toBe('Tecnología Apurímac');
  });

  it('should render natural employer name in modal', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record2);

    fixture.detectChanges();

    expect(text('.modal-heading p'))
      .toBe('María Huamán');
  });

  it('should render missing optional profile information', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record2);

    fixture.detectChanges();

    const detail = text('.detail-grid');

    expect(detail).toContain('No registrado');
    expect(detail).toContain('No registrada');
    expect(detail).toContain('Sin descripción');
  });

  it('should render missing location fallback', () => {

    fixture.detectChanges();

    component.selectedEmployer.set({
      user: employer2,
      profile: {
        ...natural,
        location: null
      }
    });

    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;

    const values = Array.from(
      root.querySelectorAll<HTMLElement>(
        '.detail-item strong'
      )
    ).map(item => item.textContent?.trim());

    expect(
      values.filter(value => value === 'No registrada')
    ).toHaveLength(2);
  });

  it('should render verification limitation in modal', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    expect(text('.detail-grid')).toContain(
      'No existe estado ni documentación de verificación en el backend.'
    );
  });

  it('should render missing profile message', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record4);

    fixture.detectChanges();

    expect(text('.modal-card .empty-state h3'))
      .toBe('Perfil no registrado');

    expect(query('.detail-grid')).toBeNull();
  });

  it('should close profile using close button', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedEmployer()).toBeNull();

    expect(query('.modal-card')).toBeNull();
  });

  it('should close profile by clicking backdrop', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.selectedEmployer()).toBeNull();

    expect(query('.modal-card')).toBeNull();
  });

  it('should preserve modal when clicking content', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.selectedEmployer()).toEqual(record1);
  });

  it('should render accessible dialog attributes', () => {

    fixture.detectChanges();

    component.selectedEmployer.set(record1);

    fixture.detectChanges();

    const dialog = query('[role="dialog"]');

    expect(dialog).not.toBeNull();

    expect(dialog?.getAttribute('aria-modal'))
      .toBe('true');

    expect(dialog?.getAttribute('aria-labelledby'))
      .toBe('admin-employer-title');
  });

});
