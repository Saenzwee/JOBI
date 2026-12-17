import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmployerProfilePage } from './profile';
import { AuthService } from '../../../../core/services/auth.service';
import { EmployerProfileService } from '../../../../core/services/employer-profile.service';
import { EmployerContextService } from '../../services/employer-context.service';
import { EmployerProfile } from '../../../../core/models/employer-profile.model';

describe('EmployerProfilePage', () => {

  let component: EmployerProfilePage;
  let fixture: ComponentFixture<EmployerProfilePage>;

  const user = {
    userId: 2,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    roles: ['EMPLEADOR']
  };

  const profile: EmployerProfile = {
    id: 10,
    userId: 2,
    employerType: 'EMPRESA',
    companyName: 'Tech Apurimac',
    ruc: '20123456789',
    description: 'Desarrollo de software',
    address: 'Av. Principal 123',
    location: 'Abancay',
    updatedAt: '2026-12-14T10:00:00'
  };

  const emptyProfile: EmployerProfile = {
    id: 10,
    userId: 2,
    employerType: 'EMPRESA',
    companyName: null,
    ruc: null,
    description: null,
    address: null,
    location: null,
    updatedAt: null
  };

  const authService = {
    currentUser: vi.fn()
  };

  const profileService = {
    createProfile: vi.fn(),
    updateMyProfile: vi.fn()
  };

  const contextService = {
    getCurrentProfile: vi.fn(),
    getCurrentUserId: vi.fn()
  };

  const loadErrorMessage =
    'No se pudo consultar el perfil. Intenta nuevamente; si todavía no tienes uno, puedes solicitar su creación.';

  function httpError(status: number, error: unknown = null) {

    return throwError(() =>
      new HttpErrorResponse({
        status,
        statusText: 'Error',
        error
      })
    );

  }

  function genericError() {

    return throwError(() =>
      new Error('Error de prueba')
    );

  }

  function prepareValidForm(): void {

    component.form.setValue({
      employerType: 'EMPRESA',
      companyName: 'Tech Apurimac',
      ruc: '20123456789',
      description: 'Desarrollo de software',
      address: 'Av. Principal 123',
      location: 'Abancay'
    });

  }

  function prepareCreation(): void {

    component.profile.set(null);

    component.startProfileCreation();

    prepareValidForm();

  }

  function prepareEditing(): void {

    component.profile.set(profile);

    component.startProfileEditing();

    prepareValidForm();

  }

  beforeEach(() => {

    vi.resetAllMocks();

    authService.currentUser.mockReturnValue(user);

    contextService.getCurrentUserId.mockReturnValue(2);

    contextService.getCurrentProfile.mockReturnValue(
      of(profile)
    );

    profileService.createProfile.mockReturnValue(
      of(profile)
    );

    profileService.updateMyProfile.mockReturnValue(
      of(profile)
    );

    TestBed.configureTestingModule({
      imports: [EmployerProfilePage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService
        },
        {
          provide: EmployerProfileService,
          useValue: profileService
        },
        {
          provide: EmployerContextService,
          useValue: contextService
        }
      ]
    });

    fixture = TestBed.createComponent(
      EmployerProfilePage
    );

    component = fixture.componentInstance;

  });

  // ==========================================
  // INICIALIZACION
  // ==========================================

  it('should create the component', () => {

    expect(component).toBeTruthy();

  });

  it('should initialize with default state', () => {

    expect(component.profile()).toBeNull();
    expect(component.loading()).toBe(true);
    expect(component.saving()).toBe(false);
    expect(component.showForm()).toBe(false);
    expect(component.loadError()).toBe('');
    expect(component.submitError()).toBe('');
    expect(component.success()).toBe('');

  });

  it('should initialize an empty form', () => {

    expect(component.form.getRawValue()).toEqual({
      employerType: '',
      companyName: '',
      ruc: '',
      description: '',
      address: '',
      location: ''
    });

  });

  it('should load the profile on initialization', () => {

    component.ngOnInit();

    expect(contextService.getCurrentProfile)
      .toHaveBeenCalledTimes(1);

    expect(component.profile()).toEqual(profile);

    expect(component.loading()).toBe(false);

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

    authService.currentUser.mockReturnValue(null);

    expect(component.fullName()).toBe('Empleador');

  });

  it('should generate user initials', () => {

    expect(component.getInitials()).toBe('CQ');

  });

  it('should generate uppercase initials', () => {

    authService.currentUser.mockReturnValue({
      ...user,
      firstName: 'ana',
      lastName: 'huaman'
    });

    expect(component.getInitials()).toBe('AH');

  });

  it('should return default initials without a user', () => {

    authService.currentUser.mockReturnValue(null);

    expect(component.getInitials()).toBe('EM');

  });

  // ==========================================
  // CARGA DEL PERFIL
  // ==========================================

  it('should load an existing employer profile', () => {

    component.loadProfile();

    expect(component.profile()).toEqual(profile);

    expect(component.loading()).toBe(false);

    expect(component.showForm()).toBe(false);

    expect(component.loadError()).toBe('');

  });

  it('should populate the form with profile information', () => {

    component.loadProfile();

    expect(component.form.getRawValue()).toEqual({
      employerType: 'EMPRESA',
      companyName: 'Tech Apurimac',
      ruc: '20123456789',
      description: 'Desarrollo de software',
      address: 'Av. Principal 123',
      location: 'Abancay'
    });

  });

  it('should replace nullable profile fields with empty strings', () => {

    contextService.getCurrentProfile.mockReturnValue(
      of(emptyProfile)
    );

    component.loadProfile();

    expect(component.form.getRawValue()).toEqual({
      employerType: 'EMPRESA',
      companyName: '',
      ruc: '',
      description: '',
      address: '',
      location: ''
    });

  });

  it('should clear previous loading errors', () => {

    component.loadError.set('Error anterior');

    component.loadProfile();

    expect(component.loadError()).toBe('');

  });

  it('should hide the form after loading an existing profile', () => {

    component.showForm.set(true);

    component.loadProfile();

    expect(component.showForm()).toBe(false);

  });

  it('should track profile loading progress', () => {

    const response = new Subject<EmployerProfile>();

    contextService.getCurrentProfile.mockReturnValue(
      response
    );

    component.loadProfile();

    expect(component.loading()).toBe(true);

    response.next(profile);
    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.profile()).toEqual(profile);

  });

  it('should open the creation form when the profile is missing', () => {

    contextService.getCurrentProfile.mockReturnValue(
      httpError(404)
    );

    component.loadProfile();

    expect(component.profile()).toBeNull();
    expect(component.showForm()).toBe(true);
    expect(component.loading()).toBe(false);
    expect(component.loadError()).toBe('');

  });

  it('should identify a missing profile from the server message', () => {

    contextService.getCurrentProfile.mockReturnValue(
      httpError(400, {
        message: 'No se encontró el perfil del empleador'
      })
    );

    component.loadProfile();

    expect(component.showForm()).toBe(true);
    expect(component.profile()).toBeNull();
    expect(component.loadError()).toBe('');
    expect(component.loading()).toBe(false);

  });

  it('should identify a missing profile with HTTP 404 and a response body', () => {

    contextService.getCurrentProfile.mockReturnValue(
      httpError(404, {
        message: 'Perfil inexistente'
      })
    );

    component.loadProfile();

    expect(component.showForm()).toBe(true);
    expect(component.loadError()).toBe('');

  });

  it.each([401, 403, 500, 0])(
    'should handle profile loading HTTP error %s',
    status => {

      contextService.getCurrentProfile.mockReturnValue(
        httpError(status)
      );

      component.loadProfile();

      expect(component.profile()).toBeNull();
      expect(component.loading()).toBe(false);
      expect(component.showForm()).toBe(false);

      expect(component.loadError())
        .toBe(loadErrorMessage);

    }
  );

  it('should handle generic profile loading errors', () => {

    contextService.getCurrentProfile.mockReturnValue(
      genericError()
    );

    component.loadProfile();

    expect(component.profile()).toBeNull();
    expect(component.loading()).toBe(false);

    expect(component.loadError())
      .toBe(loadErrorMessage);

  });

  it.each([
    null,
    'Error del servidor',
    123,
    {},
    { message: null },
    { message: 123 },
    { message: true },
    { message: 'Otro error' }
  ])(
    'should handle an unrecognized server error body %#',
    body => {

      contextService.getCurrentProfile.mockReturnValue(
        httpError(500, body)
      );

      component.loadProfile();

      expect(component.profile()).toBeNull();

      expect(component.loadError())
        .toBe(loadErrorMessage);

      expect(component.showForm()).toBe(false);
      expect(component.loading()).toBe(false);

    }
  );

  it('should clear an existing profile when loading fails', () => {

    component.profile.set(profile);

    contextService.getCurrentProfile.mockReturnValue(
      httpError(500)
    );

    component.loadProfile();

    expect(component.profile()).toBeNull();

  });

  // ==========================================
  // FORMULARIO DE CREACION
  // ==========================================

  it('should open the profile creation form', () => {

    component.startProfileCreation();

    expect(component.showForm()).toBe(true);

  });

  it('should reset previous form values on creation', () => {

    prepareValidForm();

    component.startProfileCreation();

    expect(component.form.getRawValue()).toEqual({
      employerType: '',
      companyName: '',
      ruc: '',
      description: '',
      address: '',
      location: ''
    });

  });

  it('should clear previous messages on creation', () => {

    component.submitError.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.startProfileCreation();

    expect(component.submitError()).toBe('');
    expect(component.success()).toBe('');

  });

  // ==========================================
  // FORMULARIO DE EDICION
  // ==========================================

  it('should open the profile editing form', () => {

    component.profile.set(profile);

    component.startProfileEditing();

    expect(component.showForm()).toBe(true);

    expect(component.form.controls.companyName.value)
      .toBe('Tech Apurimac');

  });

  it('should prevent editing without an existing profile', () => {

    component.profile.set(null);

    component.startProfileEditing();

    expect(component.showForm()).toBe(false);

  });

  it('should prevent editing while saving', () => {

    component.profile.set(profile);
    component.saving.set(true);

    component.startProfileEditing();

    expect(component.showForm()).toBe(false);

  });

  it('should restore profile values when editing', () => {

    component.profile.set(profile);

    component.form.controls.companyName
      .setValue('Nombre temporal');

    component.startProfileEditing();

    expect(component.form.controls.companyName.value)
      .toBe('Tech Apurimac');

  });

  it('should clear previous messages when editing', () => {

    component.profile.set(profile);

    component.submitError.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.startProfileEditing();

    expect(component.submitError()).toBe('');
    expect(component.success()).toBe('');

  });

  // ==========================================
  // CANCELACION DEL FORMULARIO
  // ==========================================

  it('should cancel profile creation', () => {

    prepareCreation();

    component.cancelProfileForm();

    expect(component.showForm()).toBe(false);

    expect(component.form.getRawValue()).toEqual({
      employerType: '',
      companyName: '',
      ruc: '',
      description: '',
      address: '',
      location: ''
    });

  });

  it('should restore original values when cancelling editing', () => {

    prepareEditing();

    component.form.controls.companyName
      .setValue('Nombre modificado');

    component.cancelProfileForm();

    expect(component.showForm()).toBe(false);

    expect(component.form.controls.companyName.value)
      .toBe('Tech Apurimac');

  });

  it('should prevent cancellation while saving', () => {

    prepareEditing();

    component.saving.set(true);

    component.cancelProfileForm();

    expect(component.showForm()).toBe(true);

  });

  it('should clear submission errors when cancelling', () => {

    prepareCreation();

    component.submitError.set('Error anterior');

    component.cancelProfileForm();

    expect(component.submitError()).toBe('');

  });

  // ==========================================
  // VALIDACIONES DEL FORMULARIO
  // ==========================================

  it('should reject an empty form', () => {

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.form.invalid).toBe(true);

    expect(component.form.controls.employerType.touched)
      .toBe(true);

    expect(profileService.createProfile)
      .not.toHaveBeenCalled();

    expect(profileService.updateMyProfile)
      .not.toHaveBeenCalled();

  });

  it.each([
    '',
    ' ',
    '   ',
    '\t',
    '\n'
  ])(
    'should reject an empty employer type %#',
    employerType => {

      prepareCreation();

      component.form.controls.employerType
        .setValue(employerType);

      component.saveProfile();
      component.confirmation.confirm();

      expect(
        component.form.controls.employerType.invalid
      ).toBe(true);

      expect(profileService.createProfile)
        .not.toHaveBeenCalled();

    }
  );

  const lengthValidations = [
    {
      field: 'employerType',
      max: 30
    },
    {
      field: 'companyName',
      max: 150
    },
    {
      field: 'ruc',
      max: 11
    },
    {
      field: 'description',
      max: 2000
    },
    {
      field: 'address',
      max: 150
    },
    {
      field: 'location',
      max: 100
    }
  ] as const;

  it.each(lengthValidations)(
    'should reject $field exceeding $max characters',
    ({ field, max }) => {

      prepareCreation();

      const control = component.form.controls[field];

      control.setValue('a'.repeat(max + 1));

      component.saveProfile();
      component.confirmation.confirm();

      expect(control.hasError('maxlength'))
        .toBe(true);

      expect(control.touched).toBe(true);

      expect(profileService.createProfile)
        .not.toHaveBeenCalled();

    }
  );

  it.each(lengthValidations)(
    'should accept $field at its maximum length of $max',
    ({ field, max }) => {

      prepareCreation();

      const value = field === 'ruc' ? '1'.repeat(max) : 'a'.repeat(max);

      const control = component.form.controls[field];

      control.setValue(value);

      expect(control.valid).toBe(true);

      component.saveProfile();
      component.confirmation.confirm();

      expect(profileService.createProfile)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            [field]: value
          })
        );

    }
  );

  it('should reject an invalid update form', () => {

    prepareEditing();

    component.form.controls.employerType
      .setValue('');

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.form.invalid).toBe(true);

    expect(profileService.updateMyProfile)
      .not.toHaveBeenCalled();

  });

  it('should require an authenticated user before saving', () => {

    prepareCreation();

    contextService.getCurrentUserId
      .mockReturnValue(null);

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.submitError()).toBe(
      'No se pudo identificar al empleador autenticado.'
    );

    expect(profileService.createProfile)
      .not.toHaveBeenCalled();

    expect(profileService.updateMyProfile)
      .not.toHaveBeenCalled();

    expect(component.saving()).toBe(false);

  });

  // ==========================================
  // CREACION DEL PERFIL
  // ==========================================

  it('should create a profile with valid information', () => {

    prepareCreation();

    component.saveProfile();
    component.confirmation.confirm();

    expect(profileService.createProfile)
      .toHaveBeenCalledWith({
        userId: 2,
        employerType: 'EMPRESA',
        companyName: 'Tech Apurimac',
        ruc: '20123456789',
        description: 'Desarrollo de software',
        address: 'Av. Principal 123',
        location: 'Abancay'
      });

    expect(profileService.updateMyProfile)
      .not.toHaveBeenCalled();

    expect(component.profile()).toEqual(profile);

    expect(component.showForm()).toBe(false);

    expect(component.saving()).toBe(false);

    expect(component.success()).toBe(
      'Tu perfil se creó correctamente.'
    );

  });

  it('should create a profile with only required fields', () => {

    component.startProfileCreation();

    component.form.controls.employerType
      .setValue('EMPRESA');

    component.saveProfile();
    component.confirmation.confirm();

    expect(profileService.createProfile)
      .toHaveBeenCalledWith({
        userId: 2,
        employerType: 'EMPRESA'
      });

  });

  it.each(lengthValidations)(
    'should reject leading or trailing whitespace in $field',
    ({ field }) => {
      prepareCreation();
      const control = component.form.controls[field];
      for (const invalidValue of [' Texto', 'Texto ', '   ']) {
        control.setValue(invalidValue);
        component.saveProfile();
        component.confirmation.confirm();
        expect(control.hasError('edgeWhitespace')).toBe(true);
        expect(control.touched).toBe(true);
        expect(profileService.createProfile).not.toHaveBeenCalled();
      }
    }
  );

  it.each(['1234567890', '123456789012', '20A23456789',
    '20-23456789', ' 20123456789', '20123456789 ', '20123456789\n'])(
    'should reject an invalid RUC %s',
    ruc => {
      prepareCreation();
      component.form.controls.ruc.setValue(ruc);
      component.saveProfile();
      component.confirmation.confirm();
      expect(component.form.controls.ruc.invalid).toBe(true);
      expect(profileService.createProfile).not.toHaveBeenCalled();
    }
  );

  it.each(['123456', '@#$'])(
    'should reject an employer type without letters: %s',
    employerType => {
      prepareCreation();
      component.form.controls.employerType.setValue(employerType);
      component.saveProfile();
      component.confirmation.confirm();
      expect(component.form.controls.employerType.hasError('pattern')).toBe(true);
      expect(profileService.createProfile).not.toHaveBeenCalled();
    }
  );

  it('should accept the RUC as a string of exactly eleven digits', () => {
    prepareCreation();
    component.form.controls.ruc.setValue('20123456789');
    component.saveProfile();
    component.confirmation.confirm();
    expect(profileService.createProfile).toHaveBeenCalledWith(
      expect.objectContaining({ ruc: '20123456789' })
    );
  });

  it('should reject an invalid RUC during an update', () => {
    prepareEditing();
    component.form.controls.ruc.setValue('2012345678');
    component.saveProfile();
    component.confirmation.confirm();
    expect(component.form.controls.ruc.invalid).toBe(true);
    expect(profileService.updateMyProfile).not.toHaveBeenCalled();
  });

  it('should prevent a duplicate submission while saving', () => {
    prepareCreation();
    const response = new Subject<EmployerProfile>();
    profileService.createProfile.mockReturnValue(response);
    component.saveProfile();
    component.confirmation.confirm();
    component.saveProfile();
    component.confirmation.confirm();
    expect(profileService.createProfile).toHaveBeenCalledTimes(1);
    response.next(profile);
    response.complete();
  });

  it('should render the RUC validation message and input attributes', () => {
    fixture.detectChanges();
    prepareCreation();
    fixture.detectChanges();
    component.form.controls.ruc.setValue('123');
    component.saveProfile();
    component.confirmation.confirm();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#ruc') as HTMLInputElement;
    const error = fixture.nativeElement.querySelector('#ruc-error');
    expect(input.maxLength).toBe(11);
    expect(input.inputMode).toBe('numeric');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('ruc-error');
    expect(error?.textContent).toContain('exactamente 11 dígitos numéricos');
  });

  it.each([
    'companyName',
    'ruc',
    'description',
    'address',
    'location'
  ] as const)(
    'should omit the empty optional field %s',
    field => {

      prepareCreation();

      component.form.controls[field].setValue('');

      component.saveProfile();
      component.confirmation.confirm();

      const request =
        profileService.createProfile.mock.calls[0][0];

      expect(request).not.toHaveProperty(field);

      expect(request.userId).toBe(2);

    }
  );

  it('should clear loading errors after successful creation', () => {

    prepareCreation();

    component.loadError.set('Error anterior');

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.loadError()).toBe('');

  });

  it('should track the creation saving state', () => {

    prepareCreation();

    const response = new Subject<EmployerProfile>();

    profileService.createProfile.mockReturnValue(
      response
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);

    response.next(profile);
    response.complete();

    expect(component.saving()).toBe(false);

    expect(component.profile()).toEqual(profile);

  });

  it('should clear previous messages before saving', () => {

    prepareCreation();

    component.submitError.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<EmployerProfile>();

    profileService.createProfile.mockReturnValue(
      response
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.submitError()).toBe('');
    expect(component.success()).toBe('');

    response.next(profile);
    response.complete();

  });

  // ==========================================
  // ACTUALIZACION DEL PERFIL
  // ==========================================

  it('should update an existing profile', () => {

    prepareEditing();

    const updatedProfile: EmployerProfile = {
      ...profile,
      companyName: 'Tech Apurimac SAC'
    };

    component.form.controls.companyName
      .setValue('Tech Apurimac SAC');

    profileService.updateMyProfile.mockReturnValue(
      of(updatedProfile)
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(profileService.updateMyProfile)
      .toHaveBeenCalledWith({
        employerType: 'EMPRESA',
        companyName: 'Tech Apurimac SAC',
        ruc: '20123456789',
        description: 'Desarrollo de software',
        address: 'Av. Principal 123',
        location: 'Abancay'
      });

    expect(profileService.createProfile)
      .not.toHaveBeenCalled();

    expect(component.profile()).toEqual(
      updatedProfile
    );

    expect(component.success()).toBe(
      'Tu perfil se actualizó correctamente.'
    );

    expect(component.showForm()).toBe(false);

    expect(component.saving()).toBe(false);

  });

  it('should not include the user id in update requests', () => {

    prepareEditing();

    component.saveProfile();
    component.confirmation.confirm();

    const request =
      profileService.updateMyProfile.mock.calls[0][0];

    expect(request).not.toHaveProperty('userId');

  });

  it('should omit empty optional fields when updating', () => {

    prepareEditing();

    component.form.setValue({
      employerType: 'EMPRESA',
      companyName: '',
      ruc: '',
      description: '',
      address: '',
      location: ''
    });

    component.saveProfile();
    component.confirmation.confirm();

    expect(profileService.updateMyProfile)
      .toHaveBeenCalledWith({
        employerType: 'EMPRESA'
      });

  });

  it('should track the update saving state', () => {

    prepareEditing();

    const response = new Subject<EmployerProfile>();

    profileService.updateMyProfile.mockReturnValue(
      response
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);

    response.next(profile);
    response.complete();

    expect(component.saving()).toBe(false);

  });

  // ==========================================
  // VALIDACION DE PROPIEDAD DEL PERFIL
  // ==========================================

  it('should reject a created profile belonging to another user', () => {

    prepareCreation();

    profileService.createProfile.mockReturnValue(
      of({
        ...profile,
        userId: 99
      })
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.profile()).toBeNull();

    expect(component.submitError()).toBe(
      'El servidor devolvió un perfil que no coincide con la cuenta actual. No se aplicarán los cambios.'
    );

    expect(component.saving()).toBe(false);
    expect(component.showForm()).toBe(true);
    expect(component.success()).toBe('');

  });

  it('should preserve the existing profile when an update belongs to another user', () => {

    prepareEditing();

    profileService.updateMyProfile.mockReturnValue(
      of({
        ...profile,
        userId: 99,
        companyName: 'Otra empresa'
      })
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.profile()).toEqual(profile);

    expect(component.submitError()).toBe(
      'El servidor devolvió un perfil que no coincide con la cuenta actual. No se aplicarán los cambios.'
    );

    expect(component.saving()).toBe(false);
    expect(component.showForm()).toBe(true);
    expect(component.success()).toBe('');

  });

  // ==========================================
  // ERRORES DE CREACION
  // ==========================================

  const commonErrors = [
    {
      status: 409,
      message: 'Ya existe un perfil para esta cuenta. Intenta volver a cargarlo.'
    },
    {
      status: 403,
      message: 'No tienes permiso para modificar este perfil.'
    },
    {
      status: 404,
      message: 'No se encontró el perfil. Vuelve a cargarlo e inténtalo nuevamente.'
    }
  ];

  it.each(commonErrors)(
    'should handle profile creation HTTP error $status',
    ({ status, message }) => {

      prepareCreation();

      profileService.createProfile.mockReturnValue(
        httpError(status)
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.submitError()).toBe(message);

      expect(component.saving()).toBe(false);

      expect(component.showForm()).toBe(true);

      expect(component.profile()).toBeNull();

      expect(component.success()).toBe('');

    }
  );

  it.each([400, 401, 422, 500, 0])(
    'should handle other creation HTTP error %s',
    status => {

      prepareCreation();

      profileService.createProfile.mockReturnValue(
        httpError(status)
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.submitError()).toBe(
        'No se pudo crear el perfil. Revisa los datos e inténtalo nuevamente.'
      );

      expect(component.saving()).toBe(false);

      expect(component.profile()).toBeNull();

    }
  );

  it('should handle generic profile creation errors', () => {

    prepareCreation();

    profileService.createProfile.mockReturnValue(
      genericError()
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.submitError()).toBe(
      'No se pudo crear el perfil. Revisa los datos e inténtalo nuevamente.'
    );

    expect(component.saving()).toBe(false);

  });

  // ==========================================
  // ERRORES DE ACTUALIZACION
  // ==========================================

  it.each(commonErrors)(
    'should handle profile update HTTP error $status',
    ({ status, message }) => {

      prepareEditing();

      profileService.updateMyProfile.mockReturnValue(
        httpError(status)
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.submitError()).toBe(message);

      expect(component.saving()).toBe(false);

      expect(component.showForm()).toBe(true);

      expect(component.profile()).toEqual(profile);

      expect(component.success()).toBe('');

    }
  );

  it.each([400, 401, 422, 500, 0])(
    'should handle other update HTTP error %s',
    status => {

      prepareEditing();

      profileService.updateMyProfile.mockReturnValue(
        httpError(status)
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.submitError()).toBe(
        'No se pudo actualizar el perfil. Revisa los datos e inténtalo nuevamente.'
      );

      expect(component.saving()).toBe(false);

      expect(component.profile()).toEqual(profile);

    }
  );

  it('should handle generic profile update errors', () => {

    prepareEditing();

    profileService.updateMyProfile.mockReturnValue(
      genericError()
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.submitError()).toBe(
      'No se pudo actualizar el perfil. Revisa los datos e inténtalo nuevamente.'
    );

    expect(component.saving()).toBe(false);

    expect(component.profile()).toEqual(profile);

  });


  it('should confirm employer profile changes before saving', () => {
    prepareEditing();
    const values = component.form.getRawValue();
    component.saveProfile();
    expect(profileService.updateMyProfile).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Guardar cambios?');
    component.confirmation.cancel();
    expect(component.form.getRawValue()).toEqual(values);
    expect(component.showForm()).toBe(true);
    component.saveProfile();
    component.confirmation.confirm();
    expect(profileService.updateMyProfile).toHaveBeenCalledTimes(1);
  });

});