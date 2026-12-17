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

import { AdminUsers } from './users';
import { UserService } from '../../../../core/services/user.service';
import { User, Role } from '../../../../core/models/auth.model';

describe('AdminUsers', () => {

  let component: AdminUsers;
  let fixture: ComponentFixture<AdminUsers>;

  let getUsers: ReturnType<typeof vi.fn>;
  let getUserById: ReturnType<typeof vi.fn>;
  let createUser: ReturnType<typeof vi.fn>;

  const worker: User = {
    id: 1,
    firstName: 'José Carlos',
    lastName: 'Quispe',
    email: 'carlos@jobi.com',
    phone: '987654321',
    active: true,
    registeredAt: '2026-12-14T10:00:00',
    roles: ['TRABAJADOR']
  };

  const employer: User = {
    id: 2,
    firstName: 'María',
    lastName: 'Huamán',
    email: 'maria@jobi.com',
    phone: null,
    active: false,
    registeredAt: '2026-12-13T10:00:00',
    roles: ['EMPLEADOR']
  };

  const admin: User = {
    id: 3,
    firstName: 'Administrador',
    lastName: 'JOBI',
    email: 'admin@jobi.com',
    phone: null,
    active: true,
    registeredAt: '2026-12-12T10:00:00',
    roles: ['ADMIN']
  };

  const users = [worker, employer, admin];

  const validForm = {
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'nuevo@jobi.com',
    phone: '987654321',
    accountType: 'TRABAJADOR' as const,
    password: 'Password123',
    confirmPassword: 'Password123'
  };

  function fillValidForm(): void {
    component.createForm.setValue(validForm);
  }

  function httpError(status: number, message?: string) {
    return throwError(() =>
      new HttpErrorResponse({
        status,
        error: message ? { message } : null
      })
    );
  }

  function query(selector: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(selector);
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('button')
    );
  }

  function button(label: string): HTMLButtonElement {
    const result = buttons().find(
      item => item.textContent?.trim() === label
    );

    if (!result) {
      throw new Error(`No se encontro el boton: ${label}`);
    }

    return result;
  }

  beforeEach(async () => {

    getUsers = vi.fn().mockReturnValue(of(users));
    getUserById = vi.fn().mockReturnValue(of(worker));
    createUser = vi.fn().mockReturnValue(of(worker));

    await TestBed.configureTestingModule({
      imports: [AdminUsers],
      providers: [
        {
          provide: UserService,
          useValue: {
            getUsers,
            getUserById,
            createUser
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminUsers);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize empty users', () => {
    expect(component.users()).toEqual([]);
    expect(component.filteredUsers()).toEqual([]);
  });

  it('should initialize loading and messages', () => {
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should initialize default filters', () => {
    expect(component.searchText()).toBe('');
    expect(component.roleFilter()).toBe('TODOS');
  });

  it('should initialize user detail state', () => {
    expect(component.selectedUser()).toBeNull();
    expect(component.loadingUserDetail()).toBe(false);
    expect(component.detailError()).toBe('');
  });

  it('should initialize creation state', () => {
    expect(component.showCreate()).toBe(false);
    expect(component.creating()).toBe(false);
    expect(component.createError()).toBe('');
    expect(component.showPassword()).toBe(false);
  });

  it('should initialize default registration form', () => {
    expect(component.createForm.getRawValue()).toEqual({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      accountType: 'TRABAJADOR',
      password: '',
      confirmPassword: ''
    });

    expect(component.createForm.invalid).toBe(true);
  });

  // ==========================================
  // 2. CARGA DE USUARIOS
  // ==========================================

  it('should load users on initialization', () => {

    const load = vi.spyOn(component, 'loadUsers');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(getUsers).toHaveBeenCalledTimes(1);
  });

  it('should populate registered users', () => {

    component.loadUsers();

    expect(component.users()).toEqual(users);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle an empty user list', () => {

    getUsers.mockReturnValue(of([]));

    component.loadUsers();

    expect(component.users()).toEqual([]);
    expect(component.filteredUsers()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous messages when refreshing', () => {

    component.error.set('Error anterior');
    component.success.set('Registro anterior');

    component.loadUsers();

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should remain loading while request is pending', () => {

    const response = new Subject<User[]>();

    getUsers.mockReturnValue(response);

    component.loading.set(false);
    component.loadUsers();

    expect(component.loading()).toBe(true);

    response.next(users);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.users()).toEqual(users);
  });

  it('should handle forbidden user listing', () => {

    getUsers.mockReturnValue(httpError(403));

    component.loadUsers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar los usuarios.'
    );
  });

  it.each([0, 400, 401, 404, 409, 500, 503])(
    'should handle listing error %i',
    status => {

      getUsers.mockReturnValue(httpError(status));

      component.loadUsers();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar los usuarios. Inténtalo nuevamente.'
      );
    }
  );

  it('should handle non HTTP listing error', () => {

    getUsers.mockReturnValue(
      throwError(() => new Error('Error inesperado'))
    );

    component.loadUsers();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar los usuarios. Inténtalo nuevamente.'
    );
  });

  it('should recover after a failed request', () => {

    getUsers
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(users));

    component.loadUsers();

    expect(component.error()).not.toBe('');

    component.loadUsers();

    expect(component.error()).toBe('');
    expect(component.users()).toEqual(users);
    expect(component.loading()).toBe(false);
  });

  it('should preserve existing users after refresh failure', () => {

    component.users.set(users);

    getUsers.mockReturnValue(httpError(500));

    component.loadUsers();

    expect(component.users()).toEqual(users);
    expect(component.error()).not.toBe('');
  });

  // ==========================================
  // 3. BUSQUEDA DE USUARIOS
  // ==========================================

  it.each([
    'José',
    'Jose',
    'JOSE',
    '  jose  ',
    'Carlos',
    'Quispe',
    'carlos@jobi.com',
    'CARLOS@JOBI.COM',
    'José Carlos Quispe',
    'carlos quispe'
  ])(
    'should find worker using search %s',
    search => {

      component.users.set(users);

      component.setSearchText(search);

      expect(component.searchText()).toBe(search);
      expect(component.filteredUsers()).toEqual([worker]);
    }
  );

  it.each([
    'María',
    'maria',
    'MARIA',
    'Huamán',
    'huaman',
    'maria@jobi.com'
  ])(
    'should find employer using search %s',
    search => {

      component.users.set(users);
      component.setSearchText(search);

      expect(component.filteredUsers()).toEqual([employer]);
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should return all users for blank search %s',
    search => {

      component.users.set(users);
      component.setSearchText(search);

      expect(component.filteredUsers()).toEqual(users);
    }
  );

  it('should search partial email', () => {

    component.users.set(users);
    component.setSearchText('@jobi.com');

    expect(component.filteredUsers()).toEqual(users);
  });

  it('should return empty results for unmatched search', () => {

    component.users.set(users);
    component.setSearchText('Usuario inexistente');

    expect(component.filteredUsers()).toEqual([]);
  });

  it('should search without requesting backend again', () => {

    component.users.set(users);
    component.setSearchText('Carlos');

    expect(component.filteredUsers()).toEqual([worker]);
    expect(getUsers).not.toHaveBeenCalled();
  });

  // ==========================================
  // 4. FILTRO POR ROLES
  // ==========================================

  it.each([
    ['TODOS', [1, 2, 3]],
    ['TRABAJADOR', [1]],
    ['EMPLEADOR', [2]],
    ['ADMIN', [3]]
  ] as const)(
    'should filter users by role %s',
    (role, expectedIds) => {

      component.users.set(users);
      component.setRoleFilter(role);

      expect(component.roleFilter()).toBe(role);

      expect(component.filteredUsers().map(user => user.id))
        .toEqual(expectedIds);
    }
  );

  it.each([
    '',
    'admin',
    'trabajador',
    'INVALIDO',
    'CLIENTE',
    ' ADMIN '
  ])(
    'should reject invalid role %s',
    role => {

      component.setRoleFilter('TRABAJADOR');
      component.setRoleFilter(role);

      expect(component.roleFilter()).toBe('TRABAJADOR');
    }
  );

  it('should combine role and text filters', () => {

    component.users.set(users);

    component.setRoleFilter('TRABAJADOR');
    component.setSearchText('jose');

    expect(component.filteredUsers()).toEqual([worker]);
  });

  it('should exclude matching name with different role', () => {

    component.users.set(users);

    component.setRoleFilter('EMPLEADOR');
    component.setSearchText('Carlos');

    expect(component.filteredUsers()).toEqual([]);
  });

  it('should include users with multiple roles', () => {

    const multipleRoles: User = {
      ...worker,
      roles: ['TRABAJADOR', 'EMPLEADOR']
    };

    component.users.set([multipleRoles]);
    component.setRoleFilter('EMPLEADOR');

    expect(component.filteredUsers()).toEqual([
      multipleRoles
    ]);
  });

  it('should exclude users without requested role', () => {

    component.users.set([
      { ...worker, roles: [] }
    ]);

    component.setRoleFilter('ADMIN');

    expect(component.filteredUsers()).toEqual([]);
  });

  it('should not mutate original user list when filtering', () => {

    component.users.set(users);
    component.setRoleFilter('ADMIN');

    expect(component.filteredUsers()).toEqual([admin]);
    expect(component.users()).toEqual(users);
  });

  // ==========================================
  // 5. APERTURA Y CIERRE DEL FORMULARIO
  // ==========================================

  it('should open creation modal', () => {

    component.openCreate();

    expect(component.showCreate()).toBe(true);
  });

  it('should reset form and messages when opening', () => {

    fillValidForm();

    component.createError.set('Error anterior');
    component.success.set('Registro anterior');
    component.showPassword.set(true);

    component.openCreate();

    expect(component.createForm.controls.firstName.value)
      .toBe('');

    expect(component.createForm.controls.password.value)
      .toBe('');

    expect(component.createError()).toBe('');
    expect(component.success()).toBe('');
    expect(component.showPassword()).toBe(false);
  });

  it('should close and reset creation modal', () => {

    component.openCreate();
    fillValidForm();
    component.createError.set('Error anterior');

    component.closeCreate();

    expect(component.showCreate()).toBe(false);
    expect(component.createError()).toBe('');

    expect(component.createForm.controls.email.value)
      .toBe('');
  });

  it('should prevent closing during creation', () => {

    component.openCreate();
    fillValidForm();
    component.creating.set(true);

    component.closeCreate();

    expect(component.showCreate()).toBe(true);

    expect(component.createForm.getRawValue())
      .toEqual(validForm);
  });

  it('should reset form touched state', () => {

    component.createForm.markAllAsTouched();

    component.openCreate();

    expect(component.createForm.untouched).toBe(true);
  });

  // ==========================================
  // 6. VALIDACION DE NOMBRES
  // ==========================================

  it.each(['firstName', 'lastName'] as const)(
    'should require %s',
    field => {

      fillValidForm();

      component.createForm.controls[field].setValue('');

      expect(
        component.createForm.controls[field].hasError('required')
      ).toBe(true);

      expect(component.createForm.invalid).toBe(true);
    }
  );

  it.each(['firstName', 'lastName'] as const)(
    'should reject whitespace in %s',
    field => {

      fillValidForm();

      component.createForm.controls[field].setValue('   ');

      expect(
        component.createForm.controls[field].hasError('pattern')
      ).toBe(true);
    }
  );

  it.each(['firstName', 'lastName'] as const)(
    'should accept 100 characters in %s',
    field => {

      fillValidForm();

      component.createForm.controls[field]
        .setValue('A'.repeat(100));

      expect(component.createForm.controls[field].valid)
        .toBe(true);
    }
  );

  it.each(['firstName', 'lastName'] as const)(
    'should reject 101 characters in %s',
    field => {

      fillValidForm();

      component.createForm.controls[field]
        .setValue('A'.repeat(101));

      expect(
        component.createForm.controls[field].hasError('maxlength')
      ).toBe(true);
    }
  );

  it.each([
    'José',
    'María Elena',
    'Ñahui',
    'Ana-María',
    'D’Angelo'
  ])(
    'should accept valid name %s',
    name => {

      fillValidForm();

      component.createForm.controls.firstName.setValue(name);

      expect(component.createForm.controls.firstName.valid)
        .toBe(true);
    }
  );

  // ==========================================
  // 7. VALIDACION DE CORREO
  // ==========================================

  it('should require email', () => {

    fillValidForm();

    component.createForm.controls.email.setValue('');

    expect(
      component.createForm.controls.email.hasError('required')
    ).toBe(true);
  });

  it.each([
    'correo',
    'correo@',
    '@jobi.com',
    'correo jobi.com',
    'correo@@jobi.com',
    ' correo@jobi.com '
  ])(
    'should reject invalid email %s',
    email => {

      fillValidForm();

      component.createForm.controls.email.setValue(email);

      expect(
        component.createForm.controls.email.hasError('email')
      ).toBe(true);
    }
  );

  it.each([
    'carlos@jobi.com',
    'usuario@gmail.com',
    'nombre.apellido@empresa.com.pe',
    'usuario+prueba@jobi.com'
  ])(
    'should accept valid email %s',
    email => {

      fillValidForm();

      component.createForm.controls.email.setValue(email);

      expect(component.createForm.controls.email.valid)
        .toBe(true);
    }
  );

  it('should reject email longer than 150 characters', () => {

    fillValidForm();

    component.createForm.controls.email.setValue(
      'a'.repeat(151) + '@jobi.com'
    );

    expect(
      component.createForm.controls.email.hasError('maxlength')
    ).toBe(true);
  });

  // ==========================================
  // 8. VALIDACION DE TELEFONO
  // ==========================================

  it.each([
    '',
    '987654321',
    '1234567',
    '+51 987654321',
    '(083) 123456',
    '987-654-321',
    '1'.repeat(15)
  ])(
    'should accept phone %s',
    phone => {

      fillValidForm();

      component.createForm.controls.phone.setValue(phone);

      expect(component.createForm.controls.phone.valid)
        .toBe(true);
    }
  );

  it.each([
    '123456',
    'telefono',
    '987ABC321',
    '987@654321',
    ' 987654321',
    '987654321 ',
    '       ',
    '+++++++',
    '1'.repeat(16),
    '1'.repeat(21)
  ])(
    'should reject invalid phone %s',
    phone => {

      fillValidForm();

      component.createForm.controls.phone.setValue(phone);

      expect(
        component.createForm.controls.phone.hasError('pattern')
      ).toBe(true);
    }
  );

  // ==========================================
  // 9. VALIDACION DE CONTRASENAS
  // ==========================================

  it('should require password', () => {

    fillValidForm();

    component.createForm.controls.password.setValue('');

    expect(
      component.createForm.controls.password.hasError('required')
    ).toBe(true);
  });

  it.each([1, 3, 6, 7])(
    'should reject password with %i characters',
    length => {

      fillValidForm();

      component.createForm.controls.password.setValue(
        'A'.repeat(length)
      );

      expect(
        component.createForm.controls.password.hasError('minlength')
      ).toBe(true);
    }
  );

  it.each([8, 12, 32, 71, 72])(
    'should accept ASCII password with %i bytes',
    length => {

      fillValidForm();

      component.createForm.controls.password.setValue(
        'A'.repeat(length)
      );

      expect(component.createForm.controls.password.valid)
        .toBe(true);
    }
  );

  it.each([73, 80, 100])(
    'should reject ASCII password with %i bytes',
    length => {

      fillValidForm();

      component.createForm.controls.password.setValue(
        'A'.repeat(length)
      );

      expect(
        component.createForm.controls.password
          .hasError('passwordTooLong')
      ).toBe(true);
    }
  );

  it('should accept multibyte password with exactly 72 bytes', () => {

    fillValidForm();

    component.createForm.controls.password.setValue(
      'á'.repeat(36)
    );

    expect(component.createForm.controls.password.valid)
      .toBe(true);
  });

  it('should reject multibyte password exceeding 72 bytes', () => {

    fillValidForm();

    component.createForm.controls.password.setValue(
      'á'.repeat(37)
    );

    expect(
      component.createForm.controls.password
        .hasError('passwordTooLong')
    ).toBe(true);
  });

  it('should require password confirmation', () => {

    fillValidForm();

    component.createForm.controls.confirmPassword.setValue('');

    expect(
      component.createForm.controls.confirmPassword
        .hasError('required')
    ).toBe(true);
  });

  it('should reject different passwords', () => {

    fillValidForm();

    component.createForm.controls.confirmPassword
      .setValue('Different123');

    expect(
      component.createForm.hasError('passwordsDoNotMatch')
    ).toBe(true);

    expect(component.createForm.invalid).toBe(true);
  });

  it('should compare passwords case sensitively', () => {

    fillValidForm();

    component.createForm.controls.confirmPassword
      .setValue('password123');

    expect(
      component.createForm.hasError('passwordsDoNotMatch')
    ).toBe(true);
  });

  it('should clear mismatch after correcting confirmation', () => {

    fillValidForm();

    component.createForm.controls.confirmPassword
      .setValue('Incorrecta');

    expect(component.createForm.invalid).toBe(true);

    component.createForm.controls.confirmPassword
      .setValue(validForm.password);

    expect(component.createForm.valid).toBe(true);
  });

  it('should accept matching passwords', () => {

    fillValidForm();

    expect(component.createForm.valid).toBe(true);

    expect(
      component.createForm.hasError('passwordsDoNotMatch')
    ).toBe(false);
  });

  // ==========================================
  // 10. VISIBILIDAD Y GENERACION DE CONTRASENA
  // ==========================================

  it('should show password', () => {

    component.togglePassword();

    expect(component.showPassword()).toBe(true);
  });

  it('should hide password', () => {

    component.showPassword.set(true);
    component.togglePassword();

    expect(component.showPassword()).toBe(false);
  });

  it('should generate a twelve character password', () => {

    component.generatePassword();

    expect(
      component.createForm.controls.password.value
    ).toHaveLength(12);
  });

  it('should generate password with allowed characters', () => {

    component.generatePassword();

    expect(
      component.createForm.controls.password.value
    ).toMatch(
      /^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789]{12}$/
    );
  });

  it('should synchronize generated password confirmation', () => {

    component.generatePassword();

    expect(
      component.createForm.controls.confirmPassword.value
    ).toBe(
      component.createForm.controls.password.value
    );

    expect(
      component.createForm.hasError('passwordsDoNotMatch')
    ).toBe(false);
  });

  it('should show generated password', () => {

    component.generatePassword();

    expect(component.showPassword()).toBe(true);
  });

  it('should generate a valid password', () => {

    fillValidForm();
    component.generatePassword();

    expect(component.createForm.valid).toBe(true);
  });

  it('should replace previous password and confirmation', () => {

    component.createForm.patchValue({
      password: 'anterior',
      confirmPassword: 'diferente'
    });

    component.generatePassword();

    expect(
      component.createForm.controls.password.value
    ).toHaveLength(12);

    expect(
      component.createForm.controls.confirmPassword.value
    ).toBe(
      component.createForm.controls.password.value
    );
  });

  // ==========================================
  // 11. CREACION DE USUARIOS
  // ==========================================

  it('should prevent submission of invalid form', () => {

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).not.toHaveBeenCalled();
    expect(component.creating()).toBe(false);
  });

  it('should mark invalid form controls as touched', () => {

    component.createUser();
    component.confirmation.confirm();

    Object.values(component.createForm.controls)
      .forEach(control => {
        expect(control.touched).toBe(true);
      });
  });

  it('should prevent submission while already creating', () => {

    fillValidForm();
    component.creating.set(true);

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).not.toHaveBeenCalled();
  });

  it('should send worker registration request', () => {

    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).toHaveBeenCalledWith({
      firstName: 'Carlos',
      lastName: 'Quispe',
      email: 'nuevo@jobi.com',
      phone: '987654321',
      accountType: 'TRABAJADOR',
      password: 'Password123'
    });
  });

  it('should send employer registration request', () => {

    fillValidForm();

    component.createForm.controls.accountType
      .setValue('EMPLEADOR');

    createUser.mockReturnValue(of(employer));

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        accountType: 'EMPLEADOR'
      })
    );
  });

  it.each([
    { firstName: '  Carlos' },
    { lastName: 'Quispe  ' },
    { firstName: 'Carlos1' },
    { lastName: 'Quispe@' },
    { phone: ' 987654321 ' },
    { phone: '       ' },
    { password: '        ', confirmPassword: '        ' }
  ])('should not send an invalid form: %j', invalidValues => {
    fillValidForm();
    component.createForm.patchValue(invalidValues);
    component.createUser();
    component.confirmation.confirm();

    expect(component.createForm.invalid).toBe(true);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('should omit an empty optional phone', () => {
    fillValidForm();
    component.createForm.controls.phone.setValue('');
    component.createUser();
    component.confirmation.confirm();

    const request = createUser.mock.calls[0][0];
    expect(request).not.toHaveProperty('phone');
  });

  it('should not send password confirmation', () => {

    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    const request = createUser.mock.calls[0][0];

    expect(request).not.toHaveProperty('confirmPassword');
  });

  it('should preserve password whitespace', () => {

    fillValidForm();

    component.createForm.patchValue({
      password: ' Password123 ',
      confirmPassword: ' Password123 '
    });

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        password: ' Password123 '
      })
    );
  });

  it('should prepend newly registered user', () => {

    component.users.set([employer, admin]);

    fillValidForm();
    component.createUser();
    component.confirmation.confirm();

    expect(component.users()).toEqual([
      worker,
      employer,
      admin
    ]);
  });

  it('should close modal after successful registration', () => {

    component.openCreate();
    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    expect(component.showCreate()).toBe(false);
    expect(component.creating()).toBe(false);
  });

  it('should reset form after successful registration', () => {

    component.openCreate();
    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    expect(component.createForm.controls.email.value)
      .toBe('');

    expect(component.createForm.controls.password.value)
      .toBe('');
  });

  it('should display successful registration message', () => {

    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    expect(component.success()).toBe(
      'Se creó la cuenta de José Carlos Quispe.'
    );
  });

  it('should clear previous creation error', () => {

    fillValidForm();
    component.createError.set('Error anterior');

    component.createUser();
    component.confirmation.confirm();

    expect(component.createError()).toBe('');
  });

  it('should prevent duplicate simultaneous submissions', () => {

    const response = new Subject<User>();

    createUser.mockReturnValue(response);

    component.openCreate();
    fillValidForm();

    component.createUser();
    component.confirmation.confirm();
    component.createUser();
    component.confirmation.confirm();
    component.createUser();
    component.confirmation.confirm();

    expect(createUser).toHaveBeenCalledTimes(1);
    expect(component.creating()).toBe(true);
    expect(component.showCreate()).toBe(true);

    response.next(worker);
    response.complete();

    expect(component.creating()).toBe(false);
    expect(component.showCreate()).toBe(false);
    expect(component.users()).toEqual([worker]);
  });

  // ==========================================
  // 12. ERRORES DE REGISTRO
  // ==========================================

  it('should display duplicate email message', () => {

    fillValidForm();

    createUser.mockReturnValue(
      httpError(409, 'El correo ya está registrado.')
    );

    component.createUser();
    component.confirmation.confirm();

    expect(component.createError()).toBe(
      'El correo ya está registrado.'
    );

    expect(component.creating()).toBe(false);
  });

  it('should display backend validation error', () => {

    fillValidForm();

    createUser.mockReturnValue(
      httpError(400, 'email: Correo inválido')
    );

    component.createUser();
    component.confirmation.confirm();

    expect(component.createError()).toBe(
      'Correo inválido.'
    );
  });

  it.each([500, 502, 503])(
    'should display generic message for server error %i',
    status => {

      fillValidForm();

      createUser.mockReturnValue(
        httpError(status, 'Internal error')
      );

      component.createUser();
      component.confirmation.confirm();

      expect(component.createError()).toBe(
        'No se pudo crear el usuario. Inténtalo nuevamente.'
      );

      expect(component.creating()).toBe(false);
    }
  );

  it.each([0, 400, 401, 403, 404, 409, 413])(
    'should handle registration error %i',
    status => {

      fillValidForm();

      createUser.mockReturnValue(httpError(status));

      component.createUser();
      component.confirmation.confirm();

      expect(component.createError()).not.toBe('');
      expect(component.creating()).toBe(false);
      expect(component.users()).toEqual([]);
    }
  );

  it('should handle unexpected registration error', () => {

    fillValidForm();

    createUser.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.createUser();
    component.confirmation.confirm();

    expect(component.createError()).toBe(
      'No se pudo crear el usuario. Inténtalo nuevamente.'
    );
  });

  it('should preserve form after failed registration', () => {

    component.openCreate();
    fillValidForm();

    createUser.mockReturnValue(httpError(409));

    component.createUser();
    component.confirmation.confirm();

    expect(component.showCreate()).toBe(true);

    expect(component.createForm.getRawValue())
      .toEqual(validForm);
  });

  it('should preserve existing users after failed registration', () => {

    component.users.set(users);
    fillValidForm();

    createUser.mockReturnValue(httpError(500));

    component.createUser();
    component.confirmation.confirm();

    expect(component.users()).toEqual(users);
  });

  it('should allow retry after failed registration', () => {

    component.openCreate();
    fillValidForm();

    createUser
      .mockReturnValueOnce(httpError(409))
      .mockReturnValueOnce(of(worker));

    component.createUser();
    component.confirmation.confirm();

    expect(component.createError()).not.toBe('');

    component.createUser();
    component.confirmation.confirm();

    expect(createUser).toHaveBeenCalledTimes(2);
    expect(component.createError()).toBe('');
    expect(component.showCreate()).toBe(false);
    expect(component.users()).toEqual([worker]);
  });

  // ==========================================
  // 13. DETALLE DEL USUARIO
  // ==========================================

  it('should request selected user details', () => {

    component.viewUser(worker);

    expect(getUserById).toHaveBeenCalledWith(worker.id);
    expect(component.selectedUser()).toEqual(worker);
    expect(component.loadingUserDetail()).toBe(false);
  });

  it('should display selected user while loading details', () => {

    const response = new Subject<User>();

    getUserById.mockReturnValue(response);

    component.viewUser(worker);

    expect(component.selectedUser()).toEqual(worker);
    expect(component.loadingUserDetail()).toBe(true);

    response.next(worker);
    response.complete();

    expect(component.loadingUserDetail()).toBe(false);
  });

  it('should replace selected user with updated details', () => {

    const details: User = {
      ...worker,
      phone: '999888777'
    };

    getUserById.mockReturnValue(of(details));

    component.viewUser(worker);

    expect(component.selectedUser()).toEqual(details);
  });

  it('should clear previous detail error', () => {

    component.detailError.set('Error anterior');

    component.viewUser(worker);

    expect(component.detailError()).toBe('');
  });

  it('should handle forbidden detail request', () => {

    getUserById.mockReturnValue(httpError(403));

    component.viewUser(worker);

    expect(component.loadingUserDetail()).toBe(false);

    expect(component.detailError()).toBe(
      'No tienes permiso para consultar este usuario.'
    );
  });

  it.each([0, 400, 401, 404, 409, 500, 503])(
    'should handle user detail error %i',
    status => {

      getUserById.mockReturnValue(httpError(status));

      component.viewUser(worker);

      expect(component.loadingUserDetail()).toBe(false);

      expect(component.detailError()).toBe(
        'No se pudo cargar el detalle del usuario.'
      );
    }
  );

  it('should handle unexpected detail error', () => {

    getUserById.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.viewUser(worker);

    expect(component.detailError()).toBe(
      'No se pudo cargar el detalle del usuario.'
    );
  });

  it('should ignore outdated details for another user', () => {

    const first = new Subject<User>();
    const second = new Subject<User>();

    getUserById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewUser(worker);
    component.viewUser(employer);

    second.next(employer);
    second.complete();

    first.next(worker);
    first.complete();

    expect(component.selectedUser()).toEqual(employer);
  });

  it('should ignore outdated detail error', () => {

    const first = new Subject<User>();
    const second = new Subject<User>();

    getUserById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewUser(worker);
    component.viewUser(employer);

    second.next(employer);
    second.complete();

    first.error(new HttpErrorResponse({ status: 403 }));

    expect(component.selectedUser()).toEqual(employer);
    expect(component.detailError()).toBe('');
  });

  it('should not reopen closed detail modal after response', () => {

    const response = new Subject<User>();

    getUserById.mockReturnValue(response);

    component.viewUser(worker);
    component.selectedUser.set(null);

    response.next(worker);
    response.complete();

    expect(component.selectedUser()).toBeNull();
    expect(component.loadingUserDetail()).toBe(false);
  });

  it('should ignore detail error after closing modal', () => {

    const response = new Subject<User>();

    getUserById.mockReturnValue(response);

    component.viewUser(worker);
    component.selectedUser.set(null);

    response.error(
      new HttpErrorResponse({ status: 500 })
    );

    expect(component.selectedUser()).toBeNull();
    expect(component.detailError()).toBe('');
  });

  // ==========================================
  // 14. FORMATO DE ROLES
  // ==========================================

  it.each([
    ['TRABAJADOR', 'Trabajador'],
    ['EMPLEADOR', 'Empleador'],
    ['ADMIN', 'Administrador']
  ] as const)(
    'should format role %s',
    (role, expected) => {

      expect(component.formatRole(role)).toBe(expected);
    }
  );

  it('should format multiple roles', () => {

    const roles: Role[] = [
      'TRABAJADOR',
      'EMPLEADOR',
      'ADMIN'
    ];

    expect(component.formatRoles(roles)).toBe(
      'Trabajador, Empleador, Administrador'
    );
  });

  it('should format single role', () => {

    expect(component.formatRoles(['ADMIN']))
      .toBe('Administrador');
  });

  it('should format empty roles', () => {

    expect(component.formatRoles([])).toBe('');
  });

  // ==========================================
  // 15. FORMATO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-14T10:00:00',
    '2026-01-01T12:00:00',
    '2024-02-29T12:00:00',
    '2027-06-15T08:30:00'
  ])(
    'should format valid date %s',
    date => {

      const expected = new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(date));

      expect(component.formatDate(date)).toBe(expected);
    }
  );

  it.each([
    '',
    'fecha invalida',
    'invalid',
    '2026-99-99'
  ])(
    'should handle invalid date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('No disponible');
    }
  );

  // ==========================================
  // 16. RENDERIZADO DEL DIRECTORIO
  // ==========================================

  it('should render user administration heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Usuarios');

    expect(text('.page-eyebrow'))
      .toBe('ADMINISTRACIÓN');
  });

  it('should render registered users table', () => {

    fixture.detectChanges();

    const rows = fixture.nativeElement
      .querySelectorAll('tbody tr');

    expect(rows.length).toBe(3);

    expect(rows[0].textContent)
      .toContain('José Carlos Quispe');

    expect(rows[1].textContent)
      .toContain('María Huamán');
  });

  it('should render active and inactive account states', () => {

    fixture.detectChanges();

    expect(text('.admin-state.active')).toBe('Activa');

    expect(text('.admin-state.inactive'))
      .toBe('Inactiva');
  });

  it('should render loading indicator', () => {

    const response = new Subject<User[]>();

    getUsers.mockReturnValue(response);

    fixture.detectChanges();

    expect(query('.spinner')).not.toBeNull();
    expect(button('Actualizar').disabled).toBe(true);

    response.next(users);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();
    expect(button('Actualizar').disabled).toBe(false);
  });

  it('should render empty directory', () => {

    getUsers.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay usuarios para mostrar');

    expect(query('table')).toBeNull();
  });

  it('should render listing error alert', () => {

    getUsers.mockReturnValue(httpError(403));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No tienes permiso para consultar los usuarios.'
    );
  });

  it('should render successful operation alert', () => {

    fixture.detectChanges();

    component.success.set('Usuario registrado');

    fixture.detectChanges();

    expect(text('.alert-success'))
      .toBe('Usuario registrado');
  });

  it('should refresh users using button', () => {

    fixture.detectChanges();

    button('Actualizar').click();

    expect(getUsers).toHaveBeenCalledTimes(2);
  });

  // ==========================================
  // 17. FILTROS DESDE LA INTERFAZ
  // ==========================================

  it('should filter users from search input', () => {

    fixture.detectChanges();

    const input = query(
      'input[aria-label="Buscar usuario"]'
    ) as HTMLInputElement;

    input.value = 'jose';

    input.dispatchEvent(
      new Event('input', { bubbles: true })
    );

    fixture.detectChanges();

    expect(component.searchText()).toBe('jose');
    expect(component.filteredUsers()).toEqual([worker]);

    expect(
      fixture.nativeElement.querySelectorAll('tbody tr').length
    ).toBe(1);
  });

  it('should filter users from role select', () => {

    fixture.detectChanges();

    const select = query(
      'select[aria-label="Filtrar por rol"]'
    ) as HTMLSelectElement;

    select.value = 'ADMIN';

    select.dispatchEvent(
      new Event('change', { bubbles: true })
    );

    fixture.detectChanges();

    expect(component.roleFilter()).toBe('ADMIN');
    expect(component.filteredUsers()).toEqual([admin]);
  });

  // ==========================================
  // 18. MODAL DE DETALLE EN HTML
  // ==========================================

  it('should open user detail using consult button', () => {

    fixture.detectChanges();

    button('Consultar').click();

    fixture.detectChanges();

    expect(text('#admin-user-title'))
      .toBe('Información del usuario');

    expect(text('.detail-grid'))
      .toContain(worker.email);

    expect(text('.detail-grid'))
      .toContain(worker.phone);
  });

  it('should display fallback for missing phone', () => {

    fixture.detectChanges();

    getUserById.mockReturnValue(of(employer));

    component.viewUser(employer);

    fixture.detectChanges();

    expect(text('.detail-grid'))
      .toContain('No registrado');

    expect(text('.detail-grid'))
      .toContain('Inactiva');
  });

  it('should display detail loading indicator', () => {

    fixture.detectChanges();

    const response = new Subject<User>();

    getUserById.mockReturnValue(response);

    component.viewUser(worker);

    fixture.detectChanges();

    expect(text('.modal-card'))
      .toContain('Cargando detalle...');

    expect(query('.detail-grid')).toBeNull();

    response.next(worker);
    response.complete();

    fixture.detectChanges();

    expect(query('.detail-grid')).not.toBeNull();
  });

  it('should display detail error in modal', () => {

    fixture.detectChanges();

    getUserById.mockReturnValue(httpError(403));

    component.viewUser(worker);

    fixture.detectChanges();

    expect(text('.modal-card .alert-error')).toBe(
      'No tienes permiso para consultar este usuario.'
    );

    expect(query('.detail-grid')).toBeNull();
  });

  it('should close detail using close button', () => {

    fixture.detectChanges();

    component.viewUser(worker);

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedUser()).toBeNull();
    expect(query('#admin-user-title')).toBeNull();
  });

  it('should close detail when clicking backdrop', () => {

    fixture.detectChanges();

    component.viewUser(worker);

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.selectedUser()).toBeNull();
  });

  it('should not close detail when clicking modal content', () => {

    fixture.detectChanges();

    component.viewUser(worker);

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.selectedUser()).toEqual(worker);
  });

  // ==========================================
  // 19. FORMULARIO DE REGISTRO EN HTML
  // ==========================================

  it('should open registration using new user button', () => {

    fixture.detectChanges();

    button('Nuevo usuario').click();

    fixture.detectChanges();

    expect(component.showCreate()).toBe(true);

    expect(text('#admin-create-title'))
      .toBe('Nuevo usuario');

    expect(query('#newFirstName')).not.toBeNull();
    expect(query('#newLastName')).not.toBeNull();
    expect(query('#newEmail')).not.toBeNull();
    expect(query('#newPhone')).not.toBeNull();
    expect(query('#newPassword')).not.toBeNull();
    expect(query('#newConfirmPassword')).not.toBeNull();
  });

  it('should offer only worker and employer account types', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    const select = query(
      '#newAccountType'
    ) as HTMLSelectElement;

    expect(
      Array.from(select.options).map(option => option.value)
    ).toEqual(['TRABAJADOR', 'EMPLEADOR']);
  });

  it('should display required field validation messages', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    button('Crear usuario').click();

    fixture.detectChanges();

    const modal = text('.modal-card');

    expect(modal).toContain('Ingresa los nombres.');
    expect(modal).toContain('Ingresa los apellidos.');

    expect(modal).toContain(
      'Ingresa un correo electrónico válido.'
    );

    expect(modal).toContain(
      'Debe tener al menos 8 caracteres, máximo 72 bytes y no contener solo espacios.'
    );

    expect(createUser).not.toHaveBeenCalled();
  });

  it('should display invalid phone message', () => {

    fixture.detectChanges();

    component.openCreate();
    fillValidForm();

    component.createForm.controls.phone.setValue('ABC');

    component.createForm.controls.phone.markAsTouched();

    fixture.detectChanges();

    expect(text('.modal-card'))
      .toContain('Ingresa un teléfono válido.');
  });

  it('should display password mismatch message', () => {

    fixture.detectChanges();

    component.openCreate();
    fillValidForm();

    component.createForm.controls.confirmPassword
      .setValue('Different123');

    component.createForm.controls.confirmPassword
      .markAsTouched();

    fixture.detectChanges();

    expect(text('.modal-card')).toContain(
      'Las contraseñas no coinciden.'
    );
  });

  it('should toggle password input types using button', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    expect(query('#newPassword')?.getAttribute('type'))
      .toBe('password');

    button('Mostrar').click();

    fixture.detectChanges();

    expect(query('#newPassword')?.getAttribute('type'))
      .toBe('text');

    expect(query('#newConfirmPassword')?.getAttribute('type'))
      .toBe('text');

    button('Ocultar').click();

    fixture.detectChanges();

    expect(query('#newPassword')?.getAttribute('type'))
      .toBe('password');
  });

  it('should generate password using interface button', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    button('Generar contraseña').click();

    fixture.detectChanges();

    const password = query(
      '#newPassword'
    ) as HTMLInputElement;

    const confirmation = query(
      '#newConfirmPassword'
    ) as HTMLInputElement;

    expect(password.value).toHaveLength(12);
    expect(confirmation.value).toBe(password.value);
    expect(password.type).toBe('text');
  });

  it('should close registration using cancel button', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    button('Cancelar').click();

    fixture.detectChanges();

    expect(component.showCreate()).toBe(false);
    expect(query('#admin-create-title')).toBeNull();
  });

  it('should close registration using close button', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.showCreate()).toBe(false);
  });

  it('should close registration when clicking backdrop', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.showCreate()).toBe(false);
  });

  it('should not close registration when clicking modal content', () => {

    fixture.detectChanges();

    component.openCreate();

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.showCreate()).toBe(true);
  });

  it('should submit valid registration from HTML form', () => {

    fixture.detectChanges();
    createUser.mockReturnValue(of({
  ...worker,
  id: 10,
  email: validForm.email
}));

    component.openCreate();
    fillValidForm();

    fixture.detectChanges();

    query('form')?.dispatchEvent(
      new Event('submit', {
        bubbles: true,
        cancelable: true
      })
    );

    fixture.detectChanges();

    expect(createUser).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Crear usuario?');
    query('.action-confirm')?.click();
    fixture.detectChanges();

    expect(createUser).toHaveBeenCalledTimes(1);
    expect(component.showCreate()).toBe(false);
    expect(query('.alert-success')).not.toBeNull();
  });

  it('should disable submission and cancellation while creating', () => {

    fixture.detectChanges();

    const response = new Subject<User>();

    createUser.mockReturnValue(response);

    component.openCreate();
    fillValidForm();

    component.createUser();
    component.confirmation.confirm();

    fixture.detectChanges();

    expect(button('Creando...').disabled).toBe(true);
    expect(button('Cancelar').disabled).toBe(true);

    query('.modal-backdrop')?.click();

    expect(component.showCreate()).toBe(true);

    response.next({
      ...worker,
      id: 10
    });

    response.complete();

    fixture.detectChanges();

    expect(component.showCreate()).toBe(false);
  });

  it('should render registration error alert', () => {

    fixture.detectChanges();

    component.openCreate();
    fillValidForm();

    createUser.mockReturnValue(
      httpError(409, 'El correo ya está registrado.')
    );

    component.createUser();
    component.confirmation.confirm();

    fixture.detectChanges();

    expect(text('.modal-card .alert-error')).toBe(
      'El correo ya está registrado.'
    );
  });


  it('should retain the new user form when the confirmation is cancelled', () => {
    component.openCreate();
    fillValidForm();
    component.createUser();
    expect(createUser).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Crear usuario?');
    expect(component.confirmation.prompt()?.detail).not.toContain(validForm.password);
    component.confirmation.cancel();
    expect(component.showCreate()).toBe(true);
    expect(component.createForm.getRawValue()).toEqual(validForm);
    expect(createUser).not.toHaveBeenCalled();
  });

});