import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmployerContextService } from './employer-context.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmployerProfileService } from '../../../core/services/employer-profile.service';
import { JobOfferService } from '../../../core/services/job-offer.service';

describe('EmployerContextService', () => {

  let service: EmployerContextService;

  const authService = {
    currentUser: vi.fn(),
    hasRole: vi.fn()
  };

  const profileService = {
    getProfileByUserId: vi.fn()
  };

  const jobOfferService = {
    getJobOffersByEmployer: vi.fn()
  };

  const profile = {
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

  const offer = {
    id: 1,
    employerId: 10,
    title: 'Desarrollador Java',
    description: 'Desarrollo de aplicaciones',
    category: 'Tecnologia',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'Tiempo completo',
    salary: 1500,
    salaryType: 'MENSUAL',
    deadline: '2027-01-15',
    status: 'ACTIVA',
    publishedAt: '2026-12-14T10:00:00'
  };

  const anotherOffer = {
    ...offer,
    id: 2,
    title: 'Desarrollador Angular'
  };

  const foreignOffer = {
    ...offer,
    id: 3,
    employerId: 99
  };

  beforeEach(() => {

    vi.resetAllMocks();

    authService.currentUser.mockReturnValue({
      userId: 2,
      roles: ['EMPLEADOR']
    });

    authService.hasRole.mockReturnValue(true);

    profileService.getProfileByUserId
      .mockReturnValue(of(profile));

    jobOfferService.getJobOffersByEmployer
      .mockReturnValue(of([offer, anotherOffer]));

    TestBed.configureTestingModule({
      providers: [
        EmployerContextService,
        {
          provide: AuthService,
          useValue: authService
        },
        {
          provide: EmployerProfileService,
          useValue: profileService
        },
        {
          provide: JobOfferService,
          useValue: jobOfferService
        }
      ]
    });

    service = TestBed.inject(EmployerContextService);

  });

  // ==========================================
  // IDENTIFICACION DEL USUARIO
  // ==========================================

  it('should create the service', () => {

    expect(service).toBeTruthy();

  });

  it('should return the authenticated user id', () => {

    expect(service.getCurrentUserId()).toBe(2);

  });

  it('should return null without an authenticated user', () => {

    authService.currentUser.mockReturnValue(null);

    expect(service.getCurrentUserId()).toBeNull();

  });

  it('should return null when user id is undefined', () => {

    authService.currentUser.mockReturnValue({
      roles: ['EMPLEADOR']
    });

    expect(service.getCurrentUserId()).toBeNull();

  });

  it('should return null when user id is null', () => {

    authService.currentUser.mockReturnValue({
      userId: null
    });

    expect(service.getCurrentUserId()).toBeNull();

  });

  // ==========================================
  // RECUPERACION DEL PERFIL
  // ==========================================

  it('should retrieve the authenticated employer profile', async () => {

    const result = await firstValueFrom(
      service.getCurrentProfile()
    );

    expect(authService.hasRole)
      .toHaveBeenCalledWith('EMPLEADOR');

    expect(profileService.getProfileByUserId)
      .toHaveBeenCalledWith(2);

    expect(result).toEqual(profile);

  });

  it.each([
    'TRABAJADOR',
    'ADMIN'
  ])('should reject users with role %s', async role => {

    authService.currentUser.mockReturnValue({
      userId: 2,
      roles: [role]
    });

    authService.hasRole.mockReturnValue(false);

    await expect(
      firstValueFrom(service.getCurrentProfile())
    ).rejects.toThrow(
      'Solo una cuenta de empleador puede abrir este espacio.'
    );

    expect(profileService.getProfileByUserId)
      .not.toHaveBeenCalled();

  });

  it('should reject unauthenticated users without employer role', async () => {

    authService.currentUser.mockReturnValue(null);
    authService.hasRole.mockReturnValue(false);

    await expect(
      firstValueFrom(service.getCurrentProfile())
    ).rejects.toThrow(
      'Solo una cuenta de empleador puede abrir este espacio.'
    );

    expect(profileService.getProfileByUserId)
      .not.toHaveBeenCalled();

  });

  it('should reject an employer without user id', async () => {

    authService.currentUser.mockReturnValue(null);

    await expect(
      firstValueFrom(service.getCurrentProfile())
    ).rejects.toThrow(
      'No se pudo identificar al empleador autenticado.'
    );

    expect(profileService.getProfileByUserId)
      .not.toHaveBeenCalled();

  });

  it('should reject a profile belonging to another user', async () => {

    profileService.getProfileByUserId.mockReturnValue(
      of({
        ...profile,
        userId: 99
      })
    );

    await expect(
      firstValueFrom(service.getCurrentProfile())
    ).rejects.toThrow(
      'El perfil recibido no pertenece al usuario autenticado.'
    );

  });

  it.each([401, 403, 404, 500])(
    'should propagate profile HTTP error %s',
    async status => {

      const error = new HttpErrorResponse({
        status,
        statusText: 'Error'
      });

      profileService.getProfileByUserId.mockReturnValue(
        throwError(() => error)
      );

      await expect(
        firstValueFrom(service.getCurrentProfile())
      ).rejects.toBe(error);

    }
  );

  // ==========================================
  // CARGA DEL CONTEXTO DEL EMPLEADOR
  // ==========================================

  it('should load the employer context', async () => {

    const result = await firstValueFrom(
      service.loadContext()
    );

    expect(profileService.getProfileByUserId)
      .toHaveBeenCalledWith(2);

    expect(jobOfferService.getJobOffersByEmployer)
      .toHaveBeenCalledWith(10);

    expect(result).toEqual({
      profile,
      jobOffers: [offer, anotherOffer]
    });

  });

  it('should filter offers belonging to another employer', async () => {

    jobOfferService.getJobOffersByEmployer.mockReturnValue(
      of([offer, foreignOffer, anotherOffer])
    );

    const result = await firstValueFrom(
      service.loadContext()
    );

    expect(result.jobOffers).toEqual([
      offer,
      anotherOffer
    ]);

    expect(result.jobOffers).not.toContainEqual(
      foreignOffer
    );

  });

  it('should handle an employer without offers', async () => {

    jobOfferService.getJobOffersByEmployer.mockReturnValue(
      of([])
    );

    const result = await firstValueFrom(
      service.loadContext()
    );

    expect(result).toEqual({
      profile,
      jobOffers: []
    });

  });

  it('should return an empty list when all offers belong to another employer', async () => {

    jobOfferService.getJobOffersByEmployer.mockReturnValue(
      of([foreignOffer])
    );

    const result = await firstValueFrom(
      service.loadContext()
    );

    expect(result.jobOffers).toEqual([]);

  });

  it('should not request offers when the user is unauthorized', async () => {

    authService.hasRole.mockReturnValue(false);

    await expect(
      firstValueFrom(service.loadContext())
    ).rejects.toThrow(
      'Solo una cuenta de empleador puede abrir este espacio.'
    );

    expect(jobOfferService.getJobOffersByEmployer)
      .not.toHaveBeenCalled();

  });

  it('should not request offers when the profile belongs to another user', async () => {

    profileService.getProfileByUserId.mockReturnValue(
      of({
        ...profile,
        userId: 99
      })
    );

    await expect(
      firstValueFrom(service.loadContext())
    ).rejects.toThrow(
      'El perfil recibido no pertenece al usuario autenticado.'
    );

    expect(jobOfferService.getJobOffersByEmployer)
      .not.toHaveBeenCalled();

  });

  it('should not request offers when profile loading fails', async () => {

    const error = new Error('Error al cargar el perfil');

    profileService.getProfileByUserId.mockReturnValue(
      throwError(() => error)
    );

    await expect(
      firstValueFrom(service.loadContext())
    ).rejects.toBe(error);

    expect(jobOfferService.getJobOffersByEmployer)
      .not.toHaveBeenCalled();

  });

  it.each([403, 404, 500])(
    'should propagate job offers HTTP error %s',
    async status => {

      const error = new HttpErrorResponse({
        status,
        statusText: 'Error'
      });

      jobOfferService.getJobOffersByEmployer.mockReturnValue(
        throwError(() => error)
      );

      await expect(
        firstValueFrom(service.loadContext())
      ).rejects.toBe(error);

    }
  );

});