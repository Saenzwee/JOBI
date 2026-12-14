import {
  Component,
  OnInit,
  DestroyRef,
  inject,
  signal,
  computed
} from '@angular/core';

import { DatePipe, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ContractService } from '../../../../core/services/contract.service';

import {
  Contract,
  ContractStatus
} from '../../../../core/models/contract.model';

type ContractFilter = 'TODOS' | ContractStatus;
type ContractAction = 'ACEPTAR' | 'CANCELAR';

@Component({
  selector: 'app-contracts',
  standalone: true,
  imports: [
    DatePipe,
    CurrencyPipe,
    RouterLink
  ],
  templateUrl: './contracts.html',
  styleUrl: './contracts.css'
})
export class Contracts implements OnInit {

  private readonly contractService = inject(ContractService);
  private readonly destroyRef = inject(DestroyRef);

  readonly contracts = signal<Contract[]>([]);
  readonly loading = signal(true);
  readonly processing = signal(false);

  readonly error = signal('');
  readonly actionError = signal('');
  readonly success = signal('');

  readonly filter = signal<ContractFilter>('TODOS');

  readonly selectedContract = signal<Contract | null>(null);
  readonly contractConfirmation = signal<Contract | null>(null);
  readonly selectedAction = signal<ContractAction | null>(null);

  readonly filters: {
    value: ContractFilter;
    label: string;
  }[] = [
    { value: 'TODOS', label: 'Todos' },
    { value: 'PENDIENTE', label: 'Pendientes' },
    { value: 'ACTIVO', label: 'Activos' },
    { value: 'FINALIZADO', label: 'Finalizados' },
    { value: 'CANCELADO', label: 'Cancelados' }
  ];

  readonly total = computed(() => this.contracts().length);

  readonly pending = computed(() =>
    this.countByStatus('PENDIENTE')
  );

  readonly active = computed(() =>
    this.countByStatus('ACTIVO')
  );

  readonly completed = computed(() =>
    this.countByStatus('FINALIZADO')
  );

  readonly cancelled = computed(() =>
    this.countByStatus('CANCELADO')
  );

  readonly filteredContracts = computed(() => {

    const filter = this.filter();

    return this.contracts()
      .filter(contract =>
        filter === 'TODOS' || contract.status === filter
      )
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
  });

  ngOnInit(): void {
    this.loadContracts();
  }

  loadContracts(): void {

    if (this.processing()) {
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.contractService
      .getMyWorkerContracts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: contracts => {

          this.contracts.set(contracts);
          this.loading.set(false);

          const selected = this.selectedContract();

          if (selected) {

            this.selectedContract.set(
              contracts.find(
                item => item.id === selected.id
              ) ?? null
            );
          }
        },

        error: error => {

          this.loading.set(false);

          if (error.status === 403) {

            this.error.set(
              'No tienes permiso para consultar estos contratos.'
            );

          } else {

            this.error.set(
              'No se pudieron cargar tus contratos. Inténtalo nuevamente.'
            );
          }
        }
      });
  }

  changeFilter(filter: ContractFilter): void {
    this.filter.set(filter);
  }

  countByStatus(status: ContractStatus): number {

    return this.contracts().filter(
      contract => contract.status === status
    ).length;
  }

  countByFilter(filter: ContractFilter): number {

    return filter === 'TODOS'
      ? this.total()
      : this.countByStatus(filter);
  }

  viewDetails(contract: Contract): void {

    if (this.processing()) {
      return;
    }

    this.selectedContract.set(contract);
  }

  closeDetails(): void {

    if (this.processing()) {
      return;
    }

    this.selectedContract.set(null);
  }

  requestAction(
    contract: Contract,
    action: ContractAction
  ): void {

    if (
      contract.status !== 'PENDIENTE'
      || this.processing()
      || this.loading()
    ) {
      return;
    }

    this.actionError.set('');
    this.success.set('');

    this.selectedContract.set(null);
    this.contractConfirmation.set(contract);
    this.selectedAction.set(action);
  }

  closeConfirmation(): void {

    if (this.processing()) {
      return;
    }

    this.contractConfirmation.set(null);
    this.selectedAction.set(null);
    this.actionError.set('');
  }

  confirmAction(): void {

    const contract = this.contractConfirmation();
    const action = this.selectedAction();

    if (
      !contract
      || !action
      || this.processing()
      || contract.status !== 'PENDIENTE'
    ) {
      return;
    }

    this.processing.set(true);
    this.actionError.set('');

    const request = action === 'ACEPTAR'
      ? this.contractService.acceptContract(contract.id)
      : this.contractService.cancelContract(contract.id);

    request
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: actualizado => {

          this.contracts.update(contracts =>
            contracts.map(item =>
              item.id === actualizado.id
                ? actualizado
                : item
            )
          );

          this.processing.set(false);

          this.contractConfirmation.set(null);
          this.selectedAction.set(null);

          this.success.set(
            action === 'ACEPTAR'
              ? 'Has aceptado el contrato correctamente.'
              : 'El contrato ha sido cancelado correctamente.'
          );
        },

        error: error => {

          this.processing.set(false);

          if (error.status === 409) {

            this.closeConfirmation();

            this.loadContracts();

            this.actionError.set(
              'El estado del contrato ha cambiado. Revisa la información actualizada.'
            );

          } else if (error.status === 403) {

            this.actionError.set(
              'No tienes permiso para realizar esta operación.'
            );

          } else if (error.status === 404) {

            this.closeConfirmation();

            this.loadContracts();

            this.actionError.set(
              'El contrato ya no está disponible.'
            );

          } else {

            this.actionError.set(
              'No se pudo completar la operación. Inténtalo nuevamente.'
            );
          }
        }
      });
  }

  getInitials(name: string): string {

    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(palabra => palabra.charAt(0).toUpperCase())
      .join('') || 'J';
  }

  formatId(id: number): string {
    return String(id).padStart(3, '0');
  }

  formatStatus(status: ContractStatus): string {

    const estados: Record<ContractStatus, string> = {
      PENDIENTE: 'Pendiente',
      ACTIVO: 'Activo',
      FINALIZADO: 'Finalizado',
      CANCELADO: 'Cancelado'
    };

    return estados[status] ?? status;
  }

  getStatusDescription(status: ContractStatus): string {

    const descripciones: Record<ContractStatus, string> = {
      PENDIENTE:
        'Este contrato está esperando tu aceptación.',
      ACTIVO:
        'Has aceptado las condiciones de este contrato.',
      FINALIZADO:
        'Este contrato ha concluido.',
      CANCELADO:
        'Este contrato ha sido cancelado.'
    };

    return descripciones[status];
  }

  getDuration(contract: Contract): string {

    if (!contract.endDate) {
      return 'Indeterminada';
    }

    const inicio = Date.parse(
      `${contract.startDate}T00:00:00Z`
    );

    const fin = Date.parse(
      `${contract.endDate}T00:00:00Z`
    );

    const dias = Math.round(
      (fin - inicio) / 86400000
    );

    if (!Number.isFinite(dias) || dias < 0) {
      return 'No disponible';
    }

    if (dias === 0) {
      return 'Mismo día';
    }

    return `${dias} ${dias === 1 ? 'día' : 'días'}`;
  }

  closeMessage(): void {
    this.success.set('');
    this.actionError.set('');
  }
}