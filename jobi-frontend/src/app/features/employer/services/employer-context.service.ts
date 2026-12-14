import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap, throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { EmployerProfileService } from '../../../core/services/employer-profile.service';
import { JobOfferService } from '../../../core/services/job-offer.service';
import { EmployerProfile } from '../../../core/models/employer-profile.model';
import { EmployerJobOffer } from '../../../core/models/job-offer.model';

export interface EmployerContext {
  profile: EmployerProfile;
  jobOffers: EmployerJobOffer[];
}

@Injectable({
  providedIn: 'root'
})
export class EmployerContextService {
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(EmployerProfileService);
  private readonly jobOfferService = inject(JobOfferService);

  getCurrentUserId(): number | null {
    return this.authService.currentUser()?.userId ?? null;
  }

  getCurrentProfile(): Observable<EmployerProfile> {
    const userId = this.getCurrentUserId();

    if (!this.authService.hasRole('EMPLEADOR')) {
      return throwError(
        () => new Error('Solo una cuenta de empleador puede abrir este espacio.')
      );
    }

    if (userId === null) {
      return throwError(
        () => new Error('No se pudo identificar al empleador autenticado.')
      );
    }

    return this.profileService.getProfileByUserId(userId).pipe(
      map(profile => {
        if (profile.userId !== userId) {
          throw new Error(
            'El perfil recibido no pertenece al usuario autenticado.'
          );
        }

        return profile;
      })
    );
  }

  loadContext(): Observable<EmployerContext> {
    return this.getCurrentProfile().pipe(
      switchMap(profile =>
        this.jobOfferService.getJobOffersByEmployer(profile.id).pipe(
          map(jobOffers => ({
            profile,
            jobOffers: jobOffers.filter(
              jobOffer => jobOffer.employerId === profile.id
            )
          }))
        )
      )
    );
  }
}
