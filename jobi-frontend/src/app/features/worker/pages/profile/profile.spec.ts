import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Profile } from './profile';

import { AuthService } from '../../../../core/services/auth.service';
import { WorkerProfileService } from '../../../../core/services/worker-profile.service';

import {
  WorkerProfile,
  WorkerProfileRequest
} from '../../../../core/models/worker-profile.model';

import {
  LoginResponse
} from '../../../../core/models/auth.model';

describe('WorkerProfile', () => {

  let component: Profile;
  let fixture: ComponentFixture<Profile>;

  const authenticatedUser: LoginResponse = {
    token: 'test-token',
    tokenType: 'Bearer',
    userId: 3,
    firstName: 'Carlos',
    lastName: 'Quispe',
    email: 'carlos@example.com',
    roles: ['TRABAJADOR']
  };

  const profileRequest: WorkerProfileRequest = {
    occupation: 'Desarrollador de software',
    description: 'Estudiante de ingeniería informática',
    skills: 'Java, Angular, MySQL',
    experience: 'Dos años de experiencia',
    practicalExperience: 'Desarrollo de aplicaciones web',
    location: 'Abancay',
    availability: 'TIEMPO_COMPLETO'
  };

  const workerProfile: WorkerProfile = {
    id: 1,
    userId: 3,
    ...profileRequest,
    updatedAt: '2026-12-14T10:00:00'
  };

  const emptyProfile: WorkerProfile = {
    id: 1,
    userId: 3,
    occupation: '',
    description: null,
    skills: null,
    experience: null,
    practicalExperience: null,
    location: null,
    availability: null,
    updatedAt: '2026-12-14T10:00:00'
  };

  const emptyRequest: WorkerProfileRequest = {
    occupation: '',
    description: '',
    skills: '',
    experience: '',
    practicalExperience: '',
    location: '',
    availability: ''
  };

  const currentUser = signal<LoginResponse | null>(
    authenticatedUser
  );

  const authServiceMock = {
    currentUser: currentUser.asReadonly()
  };

  const profileServiceMock = {
    getMyProfile: vi.fn(),
    createProfile: vi.fn(),
    updateProfile: vi.fn()
  };

  function httpError(status: number): HttpErrorResponse {
    return new HttpErrorResponse({
      status,
      statusText: 'Error de prueba'
    });
  }

  function prepareCreation(): void {
    component.profile.set(null);
    component.loading.set(false);
    component.saving.set(false);
    component.errorCarga.set('');
    component.editing.set(true);
    component.form.enable();
    component.form.reset(profileRequest);
  }

  function prepareEditing(): void {
    profileServiceMock.getMyProfile.mockReturnValue(
      of(workerProfile)
    );

    component.loadProfile();
    component.enableEditing();
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    currentUser.set(authenticatedUser);

    profileServiceMock.getMyProfile.mockReturnValue(
      of(workerProfile)
    );

    profileServiceMock.createProfile.mockReturnValue(
      of(workerProfile)
    );

    profileServiceMock.updateProfile.mockReturnValue(
      of(workerProfile)
    );

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: WorkerProfileService,
          useValue: profileServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
  });

  // ==========================================
  // 1. CREACIÓN Y ESTADO INICIAL
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize without a profile', () => {
    expect(component.profile()).toBeNull();
    expect(component.hasProfile()).toBe(false);
  });

  it('should initialize with loading enabled', () => {
    expect(component.loading()).toBe(true);
  });

  it('should initialize without saving or editing', () => {
    expect(component.saving()).toBe(false);
    expect(component.editing()).toBe(false);
  });

  it('should initialize without messages', () => {
    expect(component.error()).toBe('');
    expect(component.errorCarga()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should initialize an empty form', () => {
    expect(component.form.getRawValue()).toEqual(
      emptyRequest
    );
  });

  it('should load the profile on initialization', () => {
    component.ngOnInit();

    expect(
      profileServiceMock.getMyProfile
    ).toHaveBeenCalledTimes(1);

    expect(component.profile()).toEqual(workerProfile);
  });

  // ==========================================
  // 2. INFORMACIÓN DEL USUARIO
  // ==========================================

  it('should expose the authenticated user', () => {
    expect(component.user()).toEqual(authenticatedUser);
  });

  it('should return the full user name', () => {
    expect(component.fullName()).toBe('Carlos Quispe');
  });

  it('should return a default name without a user', () => {
    currentUser.set(null);

    expect(component.fullName()).toBe('Trabajador');
  });

  it('should react to user changes', () => {
    currentUser.set({
      ...authenticatedUser,
      firstName: 'Ana',
      lastName: 'Huaman'
    });

    expect(component.fullName()).toBe('Ana Huaman');
  });

  it('should generate user initials', () => {
    expect(component.initials()).toBe('CQ');
  });

  it('should return default initials without a user', () => {
    currentUser.set(null);

    expect(component.initials()).toBe('TR');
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
        ...authenticatedUser,
        firstName,
        lastName
      });

      expect(component.initials()).toBe(expected);
    }
  );

  // ==========================================
  // 3. PORCENTAJE DEL PERFIL
  // ==========================================

  it('should return zero percentage without a profile', () => {
    expect(component.profilePercentage()).toBe(0);
  });

  it('should return zero percentage for an empty profile', () => {
    component.profile.set(emptyProfile);

    expect(component.profilePercentage()).toBe(0);
  });

  it('should return 100 percent for a complete profile', () => {
    component.profile.set(workerProfile);

    expect(component.profilePercentage()).toBe(100);
  });

  const profileFields: (keyof WorkerProfileRequest)[] = [
    'occupation',
    'description',
    'skills',
    'experience',
    'practicalExperience',
    'location',
    'availability'
  ];

  it.each([
    [1, 14],
    [2, 29],
    [3, 43],
    [4, 57],
    [5, 71],
    [6, 86],
    [7, 100]
  ])(
    'should calculate percentage for %i completed fields',
    (completed, expected) => {

      const values = { ...emptyRequest };

      profileFields
        .slice(0, completed)
        .forEach(field => {
          values[field] = 'Información registrada';
        });

      component.profile.set({
        ...emptyProfile,
        ...values
      });

      expect(component.profilePercentage()).toBe(expected);
    }
  );

  it('should ignore whitespace-only fields', () => {
    component.profile.set({
      ...emptyProfile,
      occupation: '   ',
      description: '\t',
      skills: '\n',
      experience: ' ',
      practicalExperience: '   ',
      location: '',
      availability: null
    });

    expect(component.profilePercentage()).toBe(0);
  });

  it('should count fields containing meaningful text', () => {
    component.profile.set({
      ...emptyProfile,
      occupation: '  Programador  '
    });

    expect(component.profilePercentage()).toBe(14);
  });

  it('should recalculate percentage after profile changes', () => {
    component.profile.set(emptyProfile);

    expect(component.profilePercentage()).toBe(0);

    component.profile.set(workerProfile);

    expect(component.profilePercentage()).toBe(100);
  });

  // ==========================================
  // 4. ESTADO DEL PERFIL
  // ==========================================

  it('should return an uncompleted status without a profile', () => {
    expect(component.profileStatus()).toBe(
      'Perfil sin completar'
    );
  });

  it('should return an uncompleted status for empty fields', () => {
    component.profile.set(emptyProfile);

    expect(component.profileStatus()).toBe(
      'Perfil sin completar'
    );
  });

  it('should return an incomplete profile status', () => {
    component.profile.set({
      ...emptyProfile,
      occupation: 'Programador'
    });

    expect(component.profileStatus()).toBe(
      'Perfil incompleto'
    );
  });

  it('should classify four completed fields as incomplete', () => {
    component.profile.set({
      ...emptyProfile,
      occupation: 'Programador',
      description: 'Descripción',
      skills: 'Java',
      experience: 'Dos años'
    });

    expect(component.profilePercentage()).toBe(57);

    expect(component.profileStatus()).toBe(
      'Perfil incompleto'
    );
  });

  it('should classify five completed fields as advanced', () => {
    component.profile.set({
      ...workerProfile,
      location: null,
      availability: null
    });

    expect(component.profilePercentage()).toBe(71);

    expect(component.profileStatus()).toBe(
      'Perfil avanzado'
    );
  });

  it('should classify six completed fields as advanced', () => {
    component.profile.set({
      ...workerProfile,
      availability: null
    });

    expect(component.profilePercentage()).toBe(86);

    expect(component.profileStatus()).toBe(
      'Perfil avanzado'
    );
  });

  it('should return a complete profile status', () => {
    component.profile.set(workerProfile);

    expect(component.profileStatus()).toBe(
      'Perfil completo'
    );
  });

  // ==========================================
  // 5. HABILIDADES
  // ==========================================

  it('should return no skills without a profile', () => {
    expect(component.skillsList()).toEqual([]);
  });

  it.each([null, '', '   '])(
    'should return no skills for %s',
    skills => {

      component.profile.set({
        ...workerProfile,
        skills
      });

      expect(component.skillsList()).toEqual([]);
    }
  );

  it('should separate comma-delimited skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java, Angular, MySQL'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular',
      'MySQL'
    ]);
  });

  it('should separate semicolon-delimited skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java; Angular; MySQL'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular',
      'MySQL'
    ]);
  });

  it('should separate newline-delimited skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java\nAngular\nMySQL'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular',
      'MySQL'
    ]);
  });

  it('should handle mixed skill separators', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java, Angular; MySQL\nPython'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular',
      'MySQL',
      'Python'
    ]);
  });

  it('should trim skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: '  Java  ,  Angular  '
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular'
    ]);
  });

  it('should remove duplicated skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java, Angular, Java; Angular'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular'
    ]);
  });

  it('should remove empty skill entries', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java, , ;\n Angular,,,'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'Angular'
    ]);
  });

  it('should preserve the original skill order', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Python, Java, Angular, Python'
    });

    expect(component.skillsList()).toEqual([
      'Python',
      'Java',
      'Angular'
    ]);
  });

  it('should preserve differently capitalized skills', () => {
    component.profile.set({
      ...workerProfile,
      skills: 'Java, java, JAVA'
    });

    expect(component.skillsList()).toEqual([
      'Java',
      'java',
      'JAVA'
    ]);
  });

  // ==========================================
  // 6. CARGA DEL PERFIL
  // ==========================================

  it('should load an existing profile', () => {
    component.loadProfile();

    expect(component.profile()).toEqual(workerProfile);
    expect(component.hasProfile()).toBe(true);
    expect(component.loading()).toBe(false);
  });

  it('should populate the form with profile information', () => {
    component.loadProfile();

    expect(component.form.getRawValue()).toEqual(
      profileRequest
    );
  });

  it('should disable the form after loading a profile', () => {
    component.loadProfile();

    expect(component.form.disabled).toBe(true);
    expect(component.editing()).toBe(false);
  });

  it('should replace nullable fields with empty strings', () => {
    profileServiceMock.getMyProfile.mockReturnValue(
      of(emptyProfile)
    );

    component.loadProfile();

    expect(component.form.getRawValue()).toEqual(
      emptyRequest
    );
  });

  it('should clear previous messages before loading', () => {
    component.error.set('Error anterior');
    component.errorCarga.set('Error de carga anterior');
    component.success.set('Mensaje anterior');

    component.loadProfile();

    expect(component.error()).toBe('');
    expect(component.errorCarga()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should track loading progress', () => {
    const response = new Subject<WorkerProfile>();

    profileServiceMock.getMyProfile.mockReturnValue(
      response.asObservable()
    );

    component.loadProfile();

    expect(component.loading()).toBe(true);
    expect(component.form.disabled).toBe(true);

    response.next(workerProfile);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.profile()).toEqual(workerProfile);
  });

  it('should replace previous profile information', () => {
    component.loadProfile();

    const updatedProfile = {
      ...workerProfile,
      occupation: 'Analista de sistemas'
    };

    profileServiceMock.getMyProfile.mockReturnValue(
      of(updatedProfile)
    );

    component.loadProfile();

    expect(component.profile()).toEqual(updatedProfile);

    expect(
      component.form.controls.occupation.value
    ).toBe('Analista de sistemas');
  });

  it('should enable profile creation after HTTP 404', () => {
    profileServiceMock.getMyProfile.mockReturnValue(
      throwError(() => httpError(404))
    );

    component.loadProfile();

    expect(component.profile()).toBeNull();
    expect(component.hasProfile()).toBe(false);
    expect(component.loading()).toBe(false);
    expect(component.editing()).toBe(true);
    expect(component.form.enabled).toBe(true);
    expect(component.errorCarga()).toBe('');
  });

  it('should reset old profile data after HTTP 404', () => {
    component.loadProfile();

    profileServiceMock.getMyProfile.mockReturnValue(
      throwError(() => httpError(404))
    );

    component.loadProfile();

    expect(component.profile()).toBeNull();

    expect(component.form.getRawValue()).toEqual(
      emptyRequest
    );
  });

  it.each([400, 401, 403, 409, 500, 0])(
    'should handle profile loading HTTP error %i',
    status => {

      profileServiceMock.getMyProfile.mockReturnValue(
        throwError(() => httpError(status))
      );

      component.loadProfile();

      expect(component.loading()).toBe(false);
      expect(component.editing()).toBe(false);
      expect(component.form.disabled).toBe(true);

      expect(component.errorCarga()).toBe(
        'No se pudo cargar tu perfil profesional. Inténtalo nuevamente.'
      );
    }
  );

  it('should handle generic profile loading errors', () => {
    profileServiceMock.getMyProfile.mockReturnValue(
      throwError(() => new Error('Error inesperado'))
    );

    component.loadProfile();

    expect(component.loading()).toBe(false);

    expect(component.errorCarga()).toBe(
      'No se pudo cargar tu perfil profesional. Inténtalo nuevamente.'
    );
  });

  it('should recover after a failed profile request', () => {
    profileServiceMock.getMyProfile.mockReturnValue(
      throwError(() => httpError(500))
    );

    component.loadProfile();

    expect(component.errorCarga()).not.toBe('');

    profileServiceMock.getMyProfile.mockReturnValue(
      of(workerProfile)
    );

    component.loadProfile();

    expect(component.errorCarga()).toBe('');
    expect(component.profile()).toEqual(workerProfile);
  });

  // ==========================================
  // 7. EDICIÓN DEL PERFIL
  // ==========================================

  it('should enable profile editing', () => {
    component.loadProfile();
    component.enableEditing();

    expect(component.editing()).toBe(true);
    expect(component.form.enabled).toBe(true);
  });

  it('should clear messages when enabling editing', () => {
    component.loadProfile();

    component.error.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.enableEditing();

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should prevent editing while loading', () => {
    component.loading.set(true);

    component.enableEditing();

    expect(component.editing()).toBe(false);
  });

  it('should prevent editing while saving', () => {
    component.loadProfile();
    component.saving.set(true);

    component.enableEditing();

    expect(component.editing()).toBe(false);
    expect(component.form.disabled).toBe(true);
  });

  it('should prevent editing when loading failed', () => {
    component.loadProfile();

    component.errorCarga.set('Error de carga');

    component.enableEditing();

    expect(component.editing()).toBe(false);
    expect(component.form.disabled).toBe(true);
  });

  it('should cancel editing an existing profile', () => {
    prepareEditing();

    component.cancelEditing();

    expect(component.editing()).toBe(false);
    expect(component.form.disabled).toBe(true);
  });

  it('should restore original values when cancelling editing', () => {
    prepareEditing();

    component.form.patchValue({
      occupation: 'Ocupación modificada',
      location: 'Cusco'
    });

    component.cancelEditing();

    expect(component.form.getRawValue()).toEqual(
      profileRequest
    );
  });

  it('should reset the form when cancelling profile creation', () => {
    prepareCreation();

    component.cancelEditing();

    expect(component.form.getRawValue()).toEqual(
      emptyRequest
    );

    expect(component.editing()).toBe(true);
    expect(component.form.enabled).toBe(true);
  });

  it('should prevent cancellation while saving', () => {
    prepareEditing();

    component.form.patchValue({
      occupation: 'Ocupación modificada'
    });

    component.saving.set(true);

    component.cancelEditing();

    expect(component.editing()).toBe(true);

    expect(
      component.form.controls.occupation.value
    ).toBe('Ocupación modificada');
  });

  it('should clear messages when cancelling editing', () => {
    prepareEditing();

    component.error.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.cancelEditing();

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  // ==========================================
  // 8. VALIDACIONES DEL FORMULARIO
  // ==========================================

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should reject an empty occupation %j',
    occupation => {

      prepareCreation();

      component.form.patchValue({ occupation });

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.form.invalid).toBe(true);

      expect(component.error()).toBe(
        'Revisa los campos del formulario.'
      );

      expect(
        profileServiceMock.createProfile
      ).not.toHaveBeenCalled();
    }
  );

  const fieldLimits: {
    field: keyof WorkerProfileRequest;
    limit: number;
  }[] = [
    { field: 'occupation', limit: 100 },
    { field: 'description', limit: 2000 },
    { field: 'skills', limit: 1000 },
    { field: 'experience', limit: 2000 },
    { field: 'practicalExperience', limit: 2000 },
    { field: 'location', limit: 100 },
    { field: 'availability', limit: 100 }
  ];

  it.each(fieldLimits)(
    'should reject $field exceeding $limit characters',
    ({ field, limit }) => {

      prepareCreation();

      component.form.controls[field].setValue(
        'a'.repeat(limit + 1)
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(
        component.form.controls[field].invalid
      ).toBe(true);

      expect(
        component.form.controls[field].touched
      ).toBe(true);

      expect(
        profileServiceMock.createProfile
      ).not.toHaveBeenCalled();
    }
  );

  it.each(fieldLimits)(
    'should accept $field at its maximum length of $limit',
    ({ field, limit }) => {

      prepareCreation();

      component.form.controls[field].setValue(
        'a'.repeat(limit)
      );

      expect(
        component.form.controls[field].valid
      ).toBe(true);

      expect(component.form.valid).toBe(true);
    }
  );

  it('should accept a form with only occupation', () => {
    prepareCreation();

    component.form.reset({
      ...emptyRequest,
      occupation: 'Programador'
    });

    expect(component.form.valid).toBe(true);
  });

  it('should mark all fields as touched on invalid submission', () => {
    prepareCreation();

    component.form.reset();

    component.saveProfile();
    component.confirmation.confirm();

    Object.values(component.form.controls)
      .forEach(control => {
        expect(control.touched).toBe(true);
      });
  });

  it('should reject an invalid profile update', () => {
    prepareEditing();

    component.form.patchValue({
      occupation: ''
    });

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.updateProfile
    ).not.toHaveBeenCalled();

    expect(component.error()).toBe(
      'Revisa los campos del formulario.'
    );
  });

  // ==========================================
  // 9. INDICADORES DE CAMPOS INVÁLIDOS
  // ==========================================

  it('should not report a valid field as invalid', () => {
    prepareCreation();

    const control = component.form.controls.occupation;

    control.markAsTouched();
    control.markAsDirty();

    expect(
      component.isFieldInvalid('occupation')
    ).toBe(false);
  });

  it('should not report an untouched invalid field', () => {
    prepareCreation();

    component.form.controls.occupation.setValue('');

    expect(
      component.isFieldInvalid('occupation')
    ).toBe(false);
  });

  it('should report a touched invalid field', () => {
    prepareCreation();

    const control = component.form.controls.occupation;

    control.setValue('');
    control.markAsTouched();

    expect(
      component.isFieldInvalid('occupation')
    ).toBe(true);
  });

  it('should report a dirty invalid field', () => {
    prepareCreation();

    const control = component.form.controls.occupation;

    control.setValue('');
    control.markAsDirty();

    expect(
      component.isFieldInvalid('occupation')
    ).toBe(true);
  });

  it('should report a field exceeding its maximum length', () => {
    prepareCreation();

    const control = component.form.controls.skills;

    control.setValue('a'.repeat(1001));
    control.markAsTouched();

    expect(
      component.isFieldInvalid('skills')
    ).toBe(true);
  });

  // ==========================================
  // 10. PROTECCIÓN DEL GUARDADO
  // ==========================================

  it('should prevent saving while another request is active', () => {
    prepareCreation();

    component.saving.set(true);

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).not.toHaveBeenCalled();
  });

  it('should prevent saving while loading', () => {
    prepareCreation();

    component.loading.set(true);

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).not.toHaveBeenCalled();
  });

  it('should prevent saving when profile loading failed', () => {
    prepareCreation();

    component.errorCarga.set('Error de carga');

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).not.toHaveBeenCalled();
  });

  it('should prevent saving outside editing mode', () => {
    prepareCreation();

    component.editing.set(false);

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).not.toHaveBeenCalled();
  });

  // ==========================================
  // 11. CREACIÓN DEL PERFIL
  // ==========================================

  it('should create a profile with valid data', () => {
    prepareCreation();

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).toHaveBeenCalledWith(profileRequest);

    expect(
      profileServiceMock.updateProfile
    ).not.toHaveBeenCalled();

    expect(component.profile()).toEqual(workerProfile);
  });

  it('should display a successful creation message', () => {
    prepareCreation();

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.success()).toBe(
      'Tu perfil profesional se creó correctamente.'
    );
  });

  it('should finish editing after successful creation', () => {
    prepareCreation();

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.editing()).toBe(false);
    expect(component.saving()).toBe(false);
    expect(component.form.disabled).toBe(true);
  });

  it('should update profile completeness after creation', () => {
    prepareCreation();

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.hasProfile()).toBe(true);
    expect(component.profilePercentage()).toBe(100);
  });

  it.each(fieldLimits)(
    'should reject leading or trailing whitespace in $field',
    ({ field }) => {
      prepareCreation();
      const control = component.form.controls[field];

      for (const invalidValue of [' Texto', 'Texto ', '   ', '\tTexto']) {
        control.setValue(invalidValue);
        component.saveProfile();
        component.confirmation.confirm();
        expect(control.hasError('edgeWhitespace')).toBe(true);
        expect(control.touched).toBe(true);
        expect(profileServiceMock.createProfile).not.toHaveBeenCalled();
      }
    }
  );

  it.each(['123456', '@#$'])(
    'should reject an occupation without letters: %s',
    occupation => {
      prepareCreation();
      component.form.controls.occupation.setValue(occupation);
      component.saveProfile();
      component.confirmation.confirm();
      expect(component.form.controls.occupation.hasError('pattern')).toBe(true);
      expect(profileServiceMock.createProfile).not.toHaveBeenCalled();
    }
  );

  it('should preserve internal spaces, punctuation and line breaks', () => {
    prepareCreation();
    const request = {
      ...profileRequest,
      occupation: 'Programador C++ y diseño 3D',
      skills: 'C++, C#, Java, Angular',
      experience: 'Proyecto 1\nProyecto 2'
    };
    component.form.setValue(request);
    component.saveProfile();
    component.confirmation.confirm();
    expect(profileServiceMock.createProfile).toHaveBeenCalledWith(request);
  });

  it('should send empty strings for optional fields', () => {
    prepareCreation();

    const request = {
      ...emptyRequest,
      occupation: 'Programador'
    };

    component.form.reset(request);

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).toHaveBeenCalledWith(request);
  });

  it('should reject padded fields during an update', () => {
    prepareEditing();
    component.form.controls.location.setValue(' Abancay');
    component.saveProfile();
    component.confirmation.confirm();

    expect(component.form.controls.location.hasError('edgeWhitespace')).toBe(true);
    expect(profileServiceMock.updateProfile).not.toHaveBeenCalled();
  });

  it('should render the error below an invalid optional field', () => {
    fixture.detectChanges();
    prepareCreation();
    fixture.detectChanges();
    component.form.controls.skills.setValue(' Java');
    component.saveProfile();
    component.confirmation.confirm();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('#skills-error');
    const field = fixture.nativeElement.querySelector('#skills');
    expect(error?.textContent).toContain('sin espacios al inicio ni al final');
    expect(field?.getAttribute('aria-invalid')).toBe('true');
    expect(field?.getAttribute('aria-describedby')).toBe('skills-error');
  });

  it('should populate the form using the server response', () => {
    prepareCreation();

    const response = {
      ...workerProfile,
      occupation: 'Ingeniero de software'
    };

    profileServiceMock.createProfile.mockReturnValue(
      of(response)
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.profile()).toEqual(response);

    expect(
      component.form.controls.occupation.value
    ).toBe('Ingeniero de software');
  });

  it('should track the creation saving state', () => {
    prepareCreation();

    const response = new Subject<WorkerProfile>();

    profileServiceMock.createProfile.mockReturnValue(
      response.asObservable()
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);
    expect(component.form.disabled).toBe(true);

    response.next(workerProfile);
    response.complete();

    expect(component.saving()).toBe(false);
    expect(component.editing()).toBe(false);
  });

  it('should prevent duplicated creation requests', () => {
    prepareCreation();

    const response = new Subject<WorkerProfile>();

    profileServiceMock.createProfile.mockReturnValue(
      response.asObservable()
    );

    component.saveProfile();
    component.confirmation.confirm();
    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.createProfile
    ).toHaveBeenCalledTimes(1);

    response.next(workerProfile);
    response.complete();
  });

  it('should clear previous messages before saving', () => {
    prepareCreation();

    component.error.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<WorkerProfile>();

    profileServiceMock.createProfile.mockReturnValue(
      response.asObservable()
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');

    response.next(workerProfile);
    response.complete();
  });

  // ==========================================
  // 12. ACTUALIZACIÓN DEL PERFIL
  // ==========================================

  it('should update an existing profile', () => {
    prepareEditing();

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.updateProfile
    ).toHaveBeenCalledWith(profileRequest);

    expect(
      profileServiceMock.createProfile
    ).not.toHaveBeenCalled();
  });

  it('should display a successful update message', () => {
    prepareEditing();

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.success()).toBe(
      'Tu perfil profesional se actualizó correctamente.'
    );
  });

  it('should apply updated profile information', () => {
    prepareEditing();

    const updatedProfile = {
      ...workerProfile,
      occupation: 'Analista de sistemas',
      location: 'Cusco'
    };

    component.form.patchValue({
      occupation: 'Analista de sistemas',
      location: 'Cusco'
    });

    profileServiceMock.updateProfile.mockReturnValue(
      of(updatedProfile)
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.updateProfile
    ).toHaveBeenCalledWith({
      ...profileRequest,
      occupation: 'Analista de sistemas',
      location: 'Cusco'
    });

    expect(component.profile()).toEqual(updatedProfile);
  });

  it('should finish editing after successful update', () => {
    prepareEditing();

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.editing()).toBe(false);
    expect(component.saving()).toBe(false);
    expect(component.form.disabled).toBe(true);
  });

  it('should track the update saving state', () => {
    prepareEditing();

    const response = new Subject<WorkerProfile>();

    profileServiceMock.updateProfile.mockReturnValue(
      response.asObservable()
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);
    expect(component.form.disabled).toBe(true);

    response.next(workerProfile);
    response.complete();

    expect(component.saving()).toBe(false);
    expect(component.editing()).toBe(false);
  });

  it('should prevent duplicated update requests', () => {
    prepareEditing();

    const response = new Subject<WorkerProfile>();

    profileServiceMock.updateProfile.mockReturnValue(
      response.asObservable()
    );

    component.saveProfile();
    component.confirmation.confirm();
    component.saveProfile();
    component.confirmation.confirm();

    expect(
      profileServiceMock.updateProfile
    ).toHaveBeenCalledTimes(1);

    response.next(workerProfile);
    response.complete();
  });

  // ==========================================
  // 13. ERRORES AL GUARDAR
  // ==========================================

  const saveErrors = [
    {
      status: 400,
      message: 'Los datos ingresados no son válidos.'
    },
    {
      status: 401,
      message: 'Tu sesión ha expirado. Inicia sesión nuevamente.'
    },
    {
      status: 403,
      message: 'No tienes permiso para realizar esta operación.'
    },
    {
      status: 404,
      message: 'No se encontró tu perfil profesional. Recarga el perfil.'
    },
    {
      status: 409,
      message: 'Ya existe un perfil registrado. Recarga el perfil antes de continuar.'
    },
    {
      status: 0,
      message: 'No se pudo establecer conexión con el servidor.'
    },
    {
      status: 422,
      message: 'Ocurrió un error al guardar tu perfil.'
    },
    {
      status: 500,
      message: 'Ocurrió un error al guardar tu perfil.'
    }
  ];

  it.each(saveErrors)(
    'should handle profile creation HTTP error $status',
    ({ status, message }) => {

      prepareCreation();

      profileServiceMock.createProfile.mockReturnValue(
        throwError(() => httpError(status))
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.error()).toBe(message);
      expect(component.saving()).toBe(false);
      expect(component.editing()).toBe(true);
      expect(component.form.enabled).toBe(true);
      expect(component.profile()).toBeNull();
      expect(component.success()).toBe('');
    }
  );

  it.each(saveErrors)(
    'should handle profile update HTTP error $status',
    ({ status, message }) => {

      prepareEditing();

      profileServiceMock.updateProfile.mockReturnValue(
        throwError(() => httpError(status))
      );

      component.saveProfile();
      component.confirmation.confirm();

      expect(component.error()).toBe(message);
      expect(component.saving()).toBe(false);
      expect(component.editing()).toBe(true);
      expect(component.form.enabled).toBe(true);
      expect(component.profile()).toEqual(workerProfile);
      expect(component.success()).toBe('');
    }
  );

  it('should handle generic creation errors', () => {
    prepareCreation();

    profileServiceMock.createProfile.mockReturnValue(
      throwError(() => new Error('Error inesperado'))
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.error()).toBe(
      'Ocurrió un error al guardar tu perfil.'
    );

    expect(component.saving()).toBe(false);
    expect(component.form.enabled).toBe(true);
  });

  it('should handle generic update errors', () => {
    prepareEditing();

    profileServiceMock.updateProfile.mockReturnValue(
      throwError(() => new Error('Error inesperado'))
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.error()).toBe(
      'Ocurrió un error al guardar tu perfil.'
    );

    expect(component.profile()).toEqual(workerProfile);
  });

  it('should preserve form values after a failed request', () => {
    prepareCreation();

    profileServiceMock.createProfile.mockReturnValue(
      throwError(() => httpError(500))
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.form.getRawValue()).toEqual(
      profileRequest
    );
  });

  it('should allow retrying after a failed creation', () => {
    prepareCreation();

    profileServiceMock.createProfile.mockReturnValue(
      throwError(() => httpError(500))
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.error()).not.toBe('');

    profileServiceMock.createProfile.mockReturnValue(
      of(workerProfile)
    );

    component.saveProfile();
    component.confirmation.confirm();

    expect(component.error()).toBe('');
    expect(component.profile()).toEqual(workerProfile);

    expect(component.success()).toBe(
      'Tu perfil profesional se creó correctamente.'
    );
  });

  // ==========================================
  // 14. DISPONIBILIDAD LABORAL
  // ==========================================

  it('should expose five availability options', () => {
    expect(component.availabilityOptions).toHaveLength(5);
  });

  it.each([
    ['TIEMPO_COMPLETO', 'Tiempo completo'],
    ['MEDIO_TIEMPO', 'Medio tiempo'],
    ['POR_HORAS', 'Por horas'],
    ['FINES_DE_SEMANA', 'Fines de semana'],
    ['FLEXIBLE', 'Horario flexible']
  ])(
    'should return the availability label for %s',
    (value, expected) => {

      expect(
        component.getAvailabilityLabel(value)
      ).toBe(expected);
    }
  );

  it.each([null, undefined, ''])(
    'should handle missing availability %s',
    value => {

      expect(
        component.getAvailabilityLabel(value)
      ).toBe('No especificada');
    }
  );

  it('should format unknown availability values', () => {
    expect(
      component.getAvailabilityLabel('HORARIO_NOCTURNO')
    ).toBe('HORARIO NOCTURNO');
  });

  it('should preserve custom availability descriptions', () => {
    expect(
      component.getAvailabilityLabel('Horario personalizado')
    ).toBe('Horario personalizado');
  });

  it('should replace multiple underscores', () => {
    expect(
      component.getAvailabilityLabel('LUNES_A_VIERNES')
    ).toBe('LUNES A VIERNES');
  });


  it('should confirm a worker profile before saving and keep inputs on cancellation', () => {
    prepareCreation();
    const values = component.form.getRawValue();
    component.saveProfile();
    expect(profileServiceMock.createProfile).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.confirmLabel).toBe('Guardar perfil');
    component.confirmation.cancel();
    expect(component.form.getRawValue()).toEqual(values);
    expect(component.editing()).toBe(true);
    component.saveProfile();
    component.confirmation.confirm();
    expect(profileServiceMock.createProfile).toHaveBeenCalledTimes(1);
  });

});