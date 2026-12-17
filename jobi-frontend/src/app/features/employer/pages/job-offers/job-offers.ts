import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, ReactiveFormsModule, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '../../../../core/utils/api-error';
import {
  EmploymentType,
  EmployerJobOffer,
  JobOfferRequest,
  JobOfferStatus,
  JobOfferUpdateRequest
} from '../../../../core/models/job-offer.model';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { EmployerContextService } from '../../services/employer-context.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { formatPeruvianDate } from '../../../../shared/utils/date-utils';
import {
  deadlineDate,
  localDate,
  moneyAmount,
  noEdgeWhitespace
} from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-employer-job-offers',
  standalone: true,
  imports: [ActionConfirmation, ReactiveFormsModule, RouterLink],
  templateUrl: './job-offers.html',
  styleUrl: '../../employer-pages.css'
})
export class EmployerJobOffers implements OnInit {
  readonly confirmation = new ConfirmationAction();

  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly contextService = inject(EmployerContextService);
  private readonly jobOfferService = inject(JobOfferService);
  private readonly applicationService = inject(ApplicationService);
  private readonly router = inject(Router);

  readonly offers = signal<EmployerJobOffer[]>([]);
  readonly employerId = signal<number | null>(null);
  readonly selectedOffer = signal<EmployerJobOffer | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly detailMode = signal(false);
  readonly loadError = signal('');
  readonly formError = signal('');
  readonly success = signal('');
  readonly employmentTypeError = signal('');
  readonly savingEmploymentType = signal(false);
  readonly hasApplications = signal(false);
  readonly checkingApplications = signal(false);
  readonly selectedEmploymentType = signal<EmploymentType | ''>('');
  readonly editing = signal(false);
  readonly savingEdit = signal(false);
  readonly editError = signal('');
  readonly statusBusy = signal(false);
  readonly statusError = signal('');
  readonly confirmingDelete = signal(false);
  readonly deleting = signal(false);
  readonly deleteError = signal('');

  readonly today = localDate;

  private commonOfferFields(editing = false) {
    const fb = this.formBuilder.nonNullable;
    return {
      title: fb.control('', [Validators.required, Validators.maxLength(150), Validators.pattern(/\p{L}/u), noEdgeWhitespace]),
      description: fb.control('', [Validators.required, Validators.maxLength(5000), Validators.pattern(/\p{L}/u), noEdgeWhitespace]),
      category: fb.control('', [Validators.required, Validators.maxLength(100), Validators.pattern(/\p{L}/u), noEdgeWhitespace]),
      location: fb.control('', [Validators.required, Validators.maxLength(100), Validators.pattern(/\p{L}/u), noEdgeWhitespace]),
      modality: fb.control('', [Validators.required, Validators.maxLength(30), Validators.pattern(/\p{L}/u), noEdgeWhitespace]),
      availability: fb.control('', [Validators.maxLength(100), noEdgeWhitespace]),
      salary: fb.control<string | number | null>('', [moneyAmount]),
      salaryType: fb.control('', [Validators.maxLength(30), noEdgeWhitespace]),
      deadline: fb.control('', [
        (control: AbstractControl) => deadlineDate(control, editing ? this.selectedOffer()?.deadline ?? null : null)
      ])
    };
  }

  readonly editForm = this.formBuilder.nonNullable.group(
    this.commonOfferFields(true),
    { validators: (group: AbstractControl) => this.validateSalaryType(group, this.selectedOffer()?.employmentType ?? null) }
  );

  readonly form = this.formBuilder.nonNullable.group({
    ...this.commonOfferFields(),
    employmentType: this.formBuilder.nonNullable.control<EmploymentType | ''>(
      '',
      [Validators.required, Validators.pattern(/^(FORMAL|INFORMAL)$/), noEdgeWhitespace]
    )
  }, {
    validators: (group: AbstractControl) => this.validateSalaryType(group, group.get('employmentType')?.value)
  });

  private validateSalaryType(group: AbstractControl, employmentType: EmploymentType | '' | null): ValidationErrors | null {
    const type = group.get('salaryType')?.value;
    return employmentType === 'INFORMAL' && type
      && !['POR_HORA', 'POR_DIA', 'POR_SERVICIO'].includes(type)
      ? { informalSalaryType: true }
      : null;
  }

  isFieldInvalid(control: AbstractControl, groupError = false): boolean {
    return groupError || (control.invalid && (control.touched || control.dirty));
  }

  private buildOfferData(values: ReturnType<EmployerJobOffers['editForm']['getRawValue']>): JobOfferUpdateRequest {
    return {
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category.trim(),
      location: values.location.trim(),
      modality: values.modality.trim(),
      ...(values.availability.trim() ? { availability: values.availability.trim() } : {}),
      ...(values.salary !== null && values.salary !== undefined && values.salary !== '' ? { salary: Number(values.salary) } : {}),
      ...(values.salaryType.trim() ? { salaryType: values.salaryType.trim() } : {}),
      ...(values.deadline ? { deadline: values.deadline } : {})
    };
  }

  private applyUpdatedOffer(updated: EmployerJobOffer): void {
    this.selectedOffer.set(updated);
    this.offers.update(items =>
      items.map(item => item.id === updated.id ? updated : item)
    );
  }

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    this.detailMode.set(rawId !== null);
    this.loadOffers(rawId);
  }

  loadOffers(detailId: string | null = this.route.snapshot.paramMap.get('id')): void {
    this.loading.set(true);
    this.loadError.set('');
    this.success.set('');

    this.contextService.loadContext().subscribe({
      next: context => {
        this.employerId.set(context.profile.id);
        this.offers.set(context.jobOffers);

        if (detailId !== null) {
          const id = Number(detailId);
          if (!Number.isSafeInteger(id) || id <= 0) {
            this.loadError.set('La oferta solicitada no es válida.');
            this.loading.set(false);
            return;
          }
          this.loadOfferDetails(id);
          return;
        }

        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para consultar estas ofertas.'
            : 'No se pudieron cargar tus ofertas. Verifica que tu perfil esté creado e inténtalo nuevamente.'
        );
        this.loading.set(false);
      }
    });
  }

  loadOfferDetails(id: number): void {
    this.loading.set(true);
    this.employmentTypeError.set('');
    this.hasApplications.set(false);
    this.checkingApplications.set(false);
    this.jobOfferService.getEmployerJobOfferById(id).subscribe({
      next: offer => {
        if (offer.employerId !== this.employerId()) {
          this.selectedOffer.set(null);
          this.loadError.set('No se encontró la oferta solicitada.');
        } else {
          this.selectedOffer.set(offer);
          this.selectedEmploymentType.set(offer.employmentType ?? '');
          this.checkingApplications.set(true);
          this.applicationService.getApplicationsByJobOffer(id).subscribe({
            next: applications => {
              this.hasApplications.set(applications.length > 0);
              this.checkingApplications.set(false);
            },
            error: () => {
              this.hasApplications.set(true);
              this.employmentTypeError.set(
                'No se pudo verificar si la oferta tiene postulaciones; no es posible cambiar su tipo ahora.'
              );
              this.checkingApplications.set(false);
            }
          });
        }
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error instanceof HttpErrorResponse && error.status === 404
            ? 'No se encontró la oferta solicitada.'
            : 'No se pudo consultar la oferta. Inténtalo nuevamente.'
        );
        this.loading.set(false);
      }
    });
  }

  createOffer(): void {
    if (this.saving()) {
      return;
    }

    this.formError.set('');
    this.success.set('');

    this.form.controls.deadline.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Revisa los campos del formulario.');
      return;
    }

    const employerId = this.employerId();
    if (employerId === null) {
      this.formError.set('Completa primero tu perfil de empleador.');
      return;
    }

    const values = this.form.getRawValue();
    if (!values.employmentType) {
      this.form.controls.employmentType.markAsTouched();
      return;
    }

    const request: JobOfferRequest = {
      ...this.buildOfferData(values),
      employerId,
      employmentType: values.employmentType
    };

    this.confirmation.request({
      title: '¿Publicar oferta laboral?',
      message: 'La oferta quedará publicada y los trabajadores podrán consultarla y postular.',
      detail: `${request.title}\n${request.location} · ${this.formatEmploymentType(request.employmentType)}`,
      confirmLabel: 'Publicar oferta'
    }, () => {
      if (this.saving() || this.employerId() !== employerId) return;
      this.saving.set(true);
      this.jobOfferService.createJobOffer(request).subscribe({
        next: offer => {
          if (offer.employerId !== employerId) {
            this.formError.set(
              'El servidor devolvió una oferta asociada a otro perfil. No se agregará a tu lista.'
            );
            this.saving.set(false);
            return;
          }

          this.offers.update(items => [offer, ...items]);
          this.form.reset();
          this.showForm.set(false);
          this.success.set('La oferta se publicó correctamente.');
          this.saving.set(false);
        },
        error: error => {
          this.formError.set(
            getApiErrorMessage(
              error,
              'No se pudo publicar la oferta. Inténtalo nuevamente.'
            )
          );
          this.saving.set(false);
        }
      });
    });
  }

  setEmploymentType(value: string): void {
    if (value === 'FORMAL' || value === 'INFORMAL') {
      this.selectedEmploymentType.set(value);
    } else {
      this.selectedEmploymentType.set('');
    }
  }

  updateEmploymentType(): void {
    const offer = this.selectedOffer();
    const employmentType = this.selectedEmploymentType();
    if (!offer || !employmentType || this.hasApplications()
        || this.checkingApplications() || this.savingEmploymentType()) {
      return;
    }

    this.confirmation.request({
      title: '¿Cambiar tipo de empleo?',
      message: 'Esta clasificación determina las condiciones de postulación.',
      detail: `${offer.title}\nNuevo tipo: ${this.formatEmploymentType(employmentType)}`,
      confirmLabel: 'Cambiar tipo'
    }, () => {
      if (this.savingEmploymentType() || this.hasApplications() || this.selectedOffer()?.id !== offer.id) return;
      this.employmentTypeError.set('');
      this.savingEmploymentType.set(true);
      this.jobOfferService.updateEmploymentType(
        offer.id,
        employmentType
      ).subscribe({
        next: updated => {
          this.applyUpdatedOffer(updated);
          this.selectedEmploymentType.set(updated.employmentType ?? '');
          this.success.set('El tipo de empleo se actualizó correctamente.');
          this.savingEmploymentType.set(false);
        },
        error: error => {
          this.employmentTypeError.set(
            error instanceof HttpErrorResponse && error.status === 409
              ? 'No se puede cambiar el tipo de empleo porque la oferta ya tiene postulaciones.'
              : error instanceof HttpErrorResponse && error.status === 403
                ? 'No tienes permiso para modificar esta oferta.'
                : 'No se pudo actualizar el tipo de empleo. Inténtalo nuevamente.'
          );
          this.savingEmploymentType.set(false);
        }
      });
    });
  }

  startEdit(): void {
    const offer = this.selectedOffer();
    if (!offer || offer.status === 'CERRADA') {
      return;
    }

    this.editError.set('');
    this.success.set('');
    this.editForm.reset({
      title: offer.title,
      description: offer.description,
      category: offer.category,
      location: offer.location,
      modality: offer.modality,
      availability: offer.availability ?? '',
      salary: offer.salary === null ? '' : String(offer.salary),
      salaryType: offer.salaryType ?? '',
      deadline: offer.deadline ?? ''
    });
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.confirmation.cancel();
    this.editing.set(false);
    this.editError.set('');
  }

  saveEdit(): void {
    const offer = this.selectedOffer();
    if (!offer || this.savingEdit()) {
      return;
    }

    this.editForm.controls.deadline.updateValueAndValidity();
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      this.editError.set('Revisa los campos del formulario.');
      return;
    }

    const values = this.editForm.getRawValue();
    const request = this.buildOfferData(values);

    this.confirmation.request({
      title: '¿Guardar cambios de la oferta?',
      message: 'Se actualizarán los datos visibles de esta oferta laboral.',
      detail: request.title,
      confirmLabel: 'Guardar cambios'
    }, () => {
      if (this.savingEdit() || this.selectedOffer()?.id !== offer.id) return;
      this.editError.set('');
      this.savingEdit.set(true);
      this.jobOfferService.updateJobOffer(offer.id, request).subscribe({
        next: updated => {
          this.applyUpdatedOffer(updated);
          this.editing.set(false);
          this.success.set('La oferta se actualizó correctamente.');
          this.savingEdit.set(false);
        },
        error: error => {
          this.editError.set(
            getApiErrorMessage(
              error,
              'No se pudo actualizar la oferta. Inténtalo nuevamente.'
            )
          );
          this.savingEdit.set(false);
        }
      });
    });
  }

  changeStatus(status: JobOfferStatus): void {
    const offer = this.selectedOffer();
    if (!offer || this.statusBusy()) {
      return;
    }

    this.confirmation.request({
      title: status === 'ACTIVA' ? '¿Activar oferta?' : status === 'PAUSADA' ? '¿Pausar oferta?' : '¿Cerrar oferta?',
      message: status === 'ACTIVA' ? 'Los trabajadores podrán volver a postular.' : 'La oferta dejará de recibir nuevas postulaciones.',
      detail: offer.title,
      confirmLabel: status === 'ACTIVA' ? 'Activar oferta' : status === 'PAUSADA' ? 'Pausar oferta' : 'Cerrar oferta',
      danger: status === 'CERRADA'
    }, () => {
      if (this.statusBusy() || this.selectedOffer()?.id !== offer.id) return;
      this.statusError.set('');
      this.success.set('');
      this.statusBusy.set(true);
      this.jobOfferService.updateStatus(offer.id, status).subscribe({
        next: updated => {
          this.applyUpdatedOffer(updated);
          if (status === 'CERRADA') {
            this.editing.set(false);
          }
          this.success.set(
            status === 'ACTIVA'
              ? 'La oferta está activa nuevamente.'
              : status === 'PAUSADA'
                ? 'La oferta se pausó. No recibirá postulaciones hasta reactivarla.'
                : 'La oferta se cerró correctamente.'
          );
          this.statusBusy.set(false);
        },
        error: error => {
          this.statusError.set(
            getApiErrorMessage(
              error,
              'No se pudo cambiar el estado de la oferta.'
            )
          );
          this.statusBusy.set(false);
        }
      });
    });
  }

  deleteOffer(): void {
    const offer = this.selectedOffer();
    if (!offer || this.deleting() || this.hasApplications()) {
      return;
    }

    this.deleteError.set('');
    this.deleting.set(true);
    this.jobOfferService.deleteJobOffer(offer.id).subscribe({
      next: () => {
        void this.router.navigate(['/employer/job-offers']);
      },
      error: error => {
        this.deleteError.set(
          getApiErrorMessage(
            error,
            'No se pudo eliminar la oferta. Inténtalo nuevamente.'
          )
        );
        this.confirmingDelete.set(false);
        this.deleting.set(false);
      }
    });
  }

  formatSalary(salary: number | null, salaryType: string | null): string {
    if (salary === null) {
      return 'A convenir';
    }

    const formatted = new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      maximumFractionDigits: 2
    }).format(salary);

    return salaryType ? `${formatted} · ${this.formatLabel(salaryType)}` : formatted;
  }

  formatLabel(value: string | null): string {
    return value ? value.replaceAll('_', ' ').toLowerCase()
      .replace(/(^|\s)\S/g, letter => letter.toUpperCase()) : 'No especificada';
  }

  formatEmploymentType(value: EmploymentType | null): string {
    if (value === 'FORMAL') {
      return 'Formal';
    }
    if (value === 'INFORMAL') {
      return 'Informal';
    }
    return 'Pendiente de clasificación';
  }

  formatDate(date: string | null): string {
    if (!date) {
      return 'Sin fecha límite';
    }

    return formatPeruvianDate(
      new Date(`${date}T00:00:00`),
      'Fecha no disponible',
      'long'
    );
  }

  cancelForm(): void {
    this.confirmation.cancel();
    this.showForm.set(false);
    this.formError.set('');
  }
}
