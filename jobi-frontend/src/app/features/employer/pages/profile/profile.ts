import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { noEdgeWhitespace } from '../../../../shared/utils/form-validators';

import { EmployerProfileService } from '../../../../core/services/employer-profile.service';
import {
  EmployerProfile,
  EmployerProfileRequest,
  EmployerProfileUpdateRequest
} from '../../../../core/models/employer-profile.model';
import { AuthService } from '../../../../core/services/auth.service';
import { EmployerContextService } from '../../services/employer-context.service';

@Component({
  selector: 'app-employer-profile',
  standalone: true,
  imports: [ActionConfirmation, ReactiveFormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: '../../employer-pages.css'
})
export class EmployerProfilePage implements OnInit {
  readonly confirmation = new ConfirmationAction();

  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(EmployerProfileService);
  private readonly contextService = inject(EmployerContextService);

  readonly user = this.authService.currentUser;
  readonly profile = signal<EmployerProfile | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly loadError = signal('');
  readonly submitError = signal('');
  readonly success = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    employerType: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/\p{L}/u), noEdgeWhitespace]],
    companyName: ['', [Validators.maxLength(150), noEdgeWhitespace]],
    ruc: ['', [Validators.maxLength(11), Validators.pattern(/^[0-9]{11}$/), noEdgeWhitespace]],
    description: ['', [Validators.maxLength(2000), noEdgeWhitespace]],
    address: ['', [Validators.maxLength(150), noEdgeWhitespace]],
    location: ['', [Validators.maxLength(100), noEdgeWhitespace]]
  });

  readonly fullName = () => {
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}` : 'Empleador';
  };

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading.set(true);
    this.loadError.set('');

    this.contextService.getCurrentProfile().subscribe({
      next: profile => {
        this.profile.set(profile);
        this.setFormValues(profile);
        this.showForm.set(false);
        this.loadError.set('');
        this.loading.set(false);
      },
      error: error => {
        this.profile.set(null);
        this.loading.set(false);
        if (this.isMissingProfile(error)) {
          this.showForm.set(true);
        } else {
          this.loadError.set(
            'No se pudo consultar el perfil. Intenta nuevamente; si todavía no tienes uno, puedes solicitar su creación.'
          );
        }
      }
    });
  }

  startProfileCreation(): void {
    this.submitError.set('');
    this.success.set('');
    this.form.reset();
    this.showForm.set(true);
  }

  startProfileEditing(): void {
    const profile = this.profile();
    if (!profile || this.saving()) {
      return;
    }

    this.setFormValues(profile);
    this.submitError.set('');
    this.success.set('');
    this.showForm.set(true);
  }

  cancelProfileForm(): void {
    if (this.saving()) {
      return;
    }

    this.confirmation.cancel();
    const profile = this.profile();
    if (profile) {
      this.setFormValues(profile);
    } else {
      this.form.reset();
    }

    this.submitError.set('');
    this.showForm.set(false);
  }

  saveProfile(): void {
    if (this.saving()) {
      return;
    }

    this.submitError.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.submitError.set('Revisa los campos del formulario.');
      return;
    }

    const userId = this.contextService.getCurrentUserId();
    if (userId === null) {
      this.submitError.set('No se pudo identificar al empleador autenticado.');
      return;
    }

    const values = this.form.getRawValue();
    const updateRequest: EmployerProfileUpdateRequest = {
      employerType: values.employerType.trim(),
      ...(values.companyName.trim() ? { companyName: values.companyName.trim() } : {}),
      ...(values.ruc.trim() ? { ruc: values.ruc.trim() } : {}),
      ...(values.description.trim() ? { description: values.description.trim() } : {}),
      ...(values.address.trim() ? { address: values.address.trim() } : {}),
      ...(values.location.trim() ? { location: values.location.trim() } : {})
    };
    const existingProfile = this.profile();
    const createRequest: EmployerProfileRequest = {
      userId,
      ...updateRequest
    };

    this.confirmation.request({
      title: existingProfile ? '¿Guardar cambios?' : '¿Crear perfil empresarial?',
      message: 'Confirma que los datos del empleador son correctos.',
      detail: updateRequest.companyName || updateRequest.employerType,
      confirmLabel: 'Guardar perfil'
    }, () => {
      if (this.saving()) return;
      this.saving.set(true);
      const request = existingProfile
        ? this.profileService.updateMyProfile(updateRequest)
        : this.profileService.createProfile(createRequest);

      request.subscribe({
        next: profile => {
          if (profile.userId !== userId) {
            this.submitError.set(
              'El servidor devolvió un perfil que no coincide con la cuenta actual. No se aplicarán los cambios.'
            );
            this.saving.set(false);
            return;
          }

          this.profile.set(profile);
          this.showForm.set(false);
          this.loadError.set('');
          this.success.set(existingProfile
            ? 'Tu perfil se actualizó correctamente.'
            : 'Tu perfil se creó correctamente.');
          this.saving.set(false);
        },
        error: error => {
          this.submitError.set(
            error instanceof HttpErrorResponse && error.status === 409
              ? 'Ya existe un perfil para esta cuenta. Intenta volver a cargarlo.'
              : error instanceof HttpErrorResponse && error.status === 403
                ? 'No tienes permiso para modificar este perfil.'
                : error instanceof HttpErrorResponse && error.status === 404
                  ? 'No se encontró el perfil. Vuelve a cargarlo e inténtalo nuevamente.'
                  : existingProfile
                    ? 'No se pudo actualizar el perfil. Revisa los datos e inténtalo nuevamente.'
                    : 'No se pudo crear el perfil. Revisa los datos e inténtalo nuevamente.'
          );
          this.saving.set(false);
        }
      });
    });
  }

  isFieldInvalid(field: keyof EmployerProfileUpdateRequest): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  private setFormValues(profile: EmployerProfile): void {
    this.form.reset({
      employerType: profile.employerType,
      companyName: profile.companyName ?? '',
      ruc: profile.ruc ?? '',
      description: profile.description ?? '',
      address: profile.address ?? '',
      location: profile.location ?? ''
    });
  }

  getInitials(): string {
    const user = this.user();
    if (!user) {
      return 'EM';
    }

    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }

  private isMissingProfile(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse)) {
      return false;
    }

    const serverMessage = this.getServerMessage(error);
    return error.status === 404
      || serverMessage === 'No se encontró el perfil del empleador';
  }

  private getServerMessage(error: HttpErrorResponse): string | null {
    if (typeof error.error !== 'object' || error.error === null) {
      return null;
    }

    const message = (error.error as { message?: unknown }).message;
    return typeof message === 'string' ? message : null;
  }
}
