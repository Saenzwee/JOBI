import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, ReactiveFormsModule, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { getNameInitials } from '../../../../shared/utils/text-utils';
import { formatPeruvianDate } from '../../../../shared/utils/date-utils';
import { combineObservableLists } from '../../../../shared/utils/observable-utils';
import { isoDate, localDate, moneyAmount, noEdgeWhitespace } from '../../../../shared/utils/form-validators';

import {
  Application
} from '../../../../core/models/application.model';
import {
  Contract,
  ContractRequest,
  UpdatableContractStatus
} from '../../../../core/models/contract.model';
import { ContractService } from '../../../../core/services/contract.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';
import { EmployerContextService } from '../../services/employer-context.service';

@Component({
  selector: 'app-employer-contracts',
  standalone: true,
  imports: [ActionConfirmation, ReactiveFormsModule, RouterLink, CurrencyPipe],
  templateUrl: './contracts.html',
  styleUrl: '../../employer-pages.css'
})
export class EmployerContracts implements OnInit {
  readonly confirmation = new ConfirmationAction();

  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly contextService = inject(EmployerContextService);
  private readonly applicationService = inject(ApplicationService);
  private readonly contractService = inject(ContractService);

  readonly offers = signal<EmployerJobOffer[]>([]);
  readonly applications = signal<Application[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly actionError = signal('');
  readonly success = signal('');
  readonly selectedApplication = signal<Application | null>(null);
  readonly busyContractId = signal<number | null>(null);

  readonly acceptedApplications = computed(() =>
    this.applications().filter(application => application.status === 'ACEPTADA')
  );

  readonly applicationsWithContract = computed(() => {
    const contractApplicationIds = new Set(
      this.contracts().map(contract => contract.applicationId)
    );
    return this.acceptedApplications().filter(
      application => !contractApplicationIds.has(application.id)
    );
  });

  readonly form = this.formBuilder.nonNullable.group({
    startDate: [localDate(), [Validators.required, isoDate]],
    endDate: ['', [isoDate]],
    salary: this.formBuilder.nonNullable.control<string | number | null>('', [
      Validators.required,
      moneyAmount
    ]),
    conditions: ['', [Validators.maxLength(5000), noEdgeWhitespace]]
  }, {
    validators: (group: AbstractControl) => this.validateDateRange(group)
  });

  private validateDateRange(group: AbstractControl): ValidationErrors | null {
    const start = group.get('startDate');
    const end = group.get('endDate');

    return start?.valid && end?.valid && start.value && end.value
      && end.value < start.value
      ? { endBeforeStart: true }
      : null;
  }

  isFieldInvalid(control: AbstractControl, groupError = false): boolean {
    return groupError || (control.invalid && (control.touched || control.dirty));
  }

  private availableApplication(application: Application): Application | null {
    return this.applicationsWithContract().find(item =>
      item.id === application.id
      && item.jobOfferId === application.jobOfferId
      && this.offers().some(offer => offer.id === item.jobOfferId)
    ) ?? null;
  }

  ngOnInit(): void {
    this.loadContracts();
  }

  loadContracts(): void {
    this.loading.set(true);
    this.error.set('');

    this.contextService.loadContext().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: context => {
        this.offers.set(context.jobOffers);
        const requests = context.jobOffers.map(offer =>
          this.applicationService.getApplicationsByJobOffer(offer.id)
        );

        forkJoin({
          applications: this.combineLists(requests),
          contracts: this.contractService.getMyEmployerContracts()
        }).pipe(
          takeUntilDestroyed(this.destroyRef)
        ).subscribe({
          next: result => {
            this.applications.set(result.applications);
            this.contracts.set(result.contracts);
            this.loading.set(false);
          },
          error: error => {
            this.error.set(this.getErrorMessage(error));
            this.loading.set(false);
          }
        });
      },
      error: error => {
        this.error.set(this.getErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  openCreateForm(application: Application): void {
    if (this.saving()) return;

    this.actionError.set('');
    const available = this.availableApplication(application);
    if (!available) {
      this.actionError.set('La postulación debe estar aceptada y no tener otro contrato.');
      return;
    }

    this.selectedApplication.set(available);
    this.form.reset({
      startDate: localDate(),
      endDate: '',
      salary: '',
      conditions: ''
    });
  }

  closeCreateForm(): void {
    if (!this.saving()) {
      this.confirmation.cancel();
      this.selectedApplication.set(null);
    }
  }

  createContract(): void {
    if (this.saving()) return;

    this.actionError.set('');
    this.success.set('');

    const selected = this.selectedApplication();
    if (!selected) {
      this.actionError.set('Selecciona una postulación aceptada.');
      return;
    }

    const application = this.availableApplication(selected);
    if (!application) {
      this.actionError.set('La postulación debe estar aceptada y no tener otro contrato.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.actionError.set(
        this.form.hasError('endBeforeStart')
          ? 'La fecha de término no puede ser anterior a la fecha de inicio.'
          : 'Revisa los campos del formulario.'
      );
      return;
    }

    const values = this.form.getRawValue();
    const request: ContractRequest = {
      applicationId: application.id,
      startDate: values.startDate,
      salary: Number(values.salary),
      ...(values.endDate ? { endDate: values.endDate } : {}),
      ...(values.conditions.trim() ? { conditions: values.conditions.trim() } : {})
    };

    this.confirmation.request({
      title: '¿Crear contrato laboral?',
      message: 'El contrato quedará pendiente de aceptación del trabajador.',
      detail: `${application.workerFirstName} ${application.workerLastName}\n${this.getOfferTitle(application.jobOfferId)}\nRemuneración: S/ ${request.salary.toFixed(2)}`,
      confirmLabel: 'Crear contrato'
    }, () => {
      if (this.saving() || !this.availableApplication(application)) return;
      this.saving.set(true);
      this.contractService.createContract(request).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: contract => {
          const ownedOffer = this.offers().some(
            offer => offer.id === contract.jobOfferId
          );
          if (!ownedOffer || contract.applicationId !== application.id
            || contract.jobOfferId !== application.jobOfferId) {
            this.actionError.set(
              'El servidor devolvió un contrato que no coincide con la postulación seleccionada. No se agregará.'
            );
            this.saving.set(false);
            return;
          }

          this.contracts.update(items => [contract, ...items]);
          this.selectedApplication.set(null);
          this.success.set('El contrato se creó y quedó pendiente de aceptación.');
          this.saving.set(false);
        },
        error: error => {
          this.actionError.set(
            error instanceof HttpErrorResponse && error.status === 409
              ? 'La postulación debe estar aceptada y no tener otro contrato.'
              : error instanceof HttpErrorResponse && error.status === 400
                ? 'Revisa las fechas y el salario ingresados.'
                : 'No se pudo crear el contrato. Inténtalo nuevamente.'
          );
          this.saving.set(false);
        }
      });
    });
  }

  updateStatus(contract: Contract, status: UpdatableContractStatus): void {

    this.confirmation.request({
      title: status === 'CANCELADO' ? '¿Cancelar contrato?' : '¿Finalizar contrato?',
      message: 'Confirma el cambio de estado del contrato laboral.',
      detail: `${contract.workerFirstName} ${contract.workerLastName}\n${contract.jobTitle}`,
      confirmLabel: status === 'CANCELADO' ? 'Cancelar contrato' : 'Finalizar contrato',
      danger: status === 'CANCELADO'
    }, () => {
      if (this.busyContractId() !== null) return;
      this.actionError.set('');
      this.success.set('');
      this.busyContractId.set(contract.id);

      this.contractService.updateStatus(contract.id, status).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: updated => {
          this.contracts.update(items =>
            items.map(item => item.id === updated.id ? updated : item)
          );
          this.success.set(`El estado del contrato cambió a ${updated.status}.`);
          this.busyContractId.set(null);
        },
        error: error => {
          this.actionError.set(
            error instanceof HttpErrorResponse && error.status === 403
              ? 'El backend no autoriza esta transición para el empleador.'
              : error instanceof HttpErrorResponse && error.status === 409
                ? 'El estado del contrato cambió o esta transición ya no está permitida.'
                : 'No se pudo actualizar el estado del contrato.'
          );
          this.busyContractId.set(null);
        }
      });
    });
  }

  getOfferTitle(offerId: number): string {
    return this.offers().find(offer => offer.id === offerId)?.title
      ?? 'Oferta laboral';
  }

  getInitials(name: string): string {
  return getNameInitials(name, 'U');
}

  formatDate(date: string | null): string {
  if (!date) {
    return 'Sin fecha de término';
  }

  return formatPeruvianDate(
    new Date(`${date.slice(0, 10)}T00:00:00`)
  );
}

  canCancel(contract: Contract): boolean {
    return contract.status === 'PENDIENTE';
  }

  canFinalize(contract: Contract): boolean {
    return contract.status === 'ACTIVO';
  }

  private combineLists(
  requests: Observable<Application[]>[]
): Observable<Application[]> {
  return combineObservableLists(requests);
}

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
      }
      if (error.status === 403) {
        return 'No tienes permiso para consultar estos contratos.';
      }
      if (error.status === 0) {
        return 'No se pudo establecer conexión con el servidor.';
      }
    }

    return 'No se pudieron cargar los contratos y postulaciones aceptadas.';
  }
}
