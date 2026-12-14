import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  Contract,
  ContractStatus,
  UpdatableContractStatus
} from '../../../../core/models/contract.model';
import { ContractService } from '../../../../core/services/contract.service';

interface ContractTransition {
  contract: Contract;
  status: UpdatableContractStatus;
}

@Component({
  selector: 'app-admin-contracts',
  standalone: true,
  templateUrl: './contracts.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminContracts implements OnInit {
  private readonly contractService = inject(ContractService);

  readonly contracts = signal<Contract[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly searchText = signal('');
  readonly statusFilter = signal<ContractStatus | 'TODOS'>('TODOS');
  readonly selectedContract = signal<Contract | null>(null);
  readonly loadingContractDetail = signal(false);
  readonly detailError = signal('');
  readonly pendingTransition = signal<ContractTransition | null>(null);
  readonly busyContractId = signal<number | null>(null);

  readonly filteredContracts = computed(() => {
    const search = this.normalize(this.searchText());
    const status = this.statusFilter();
    return this.contracts().filter(contract => {
      const searchable = [
        contract.workerFirstName,
        contract.workerLastName,
        contract.companyName,
        contract.jobTitle
      ].join(' ');
      return (status === 'TODOS' || contract.status === status)
        && (!search || this.normalize(searchable).includes(search));
    });
  });

  ngOnInit(): void {
    this.loadContracts();
  }

  loadContracts(): void {
    this.loading.set(true);
    this.error.set('');
    this.contractService.getContracts().subscribe({
      next: contracts => {
        this.contracts.set(contracts);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para consultar los contratos.'
            : 'No se pudieron cargar los contratos.'
        );
      }
    });
  }

  setSearchText(value: string): void {
    this.searchText.set(value);
  }

  setStatusFilter(value: string): void {
    if (value === 'TODOS'
        || value === 'PENDIENTE'
        || value === 'ACTIVO'
        || value === 'FINALIZADO'
        || value === 'CANCELADO') {
      this.statusFilter.set(value);
    }
  }

  viewContract(contract: Contract): void {
    this.selectedContract.set(contract);
    this.loadingContractDetail.set(true);
    this.detailError.set('');
    this.contractService.getContractById(contract.id).subscribe({
      next: details => {
        if (this.selectedContract()?.id === contract.id) {
          this.selectedContract.set(details);
        }
        this.loadingContractDetail.set(false);
      },
      error: () => {
        this.loadingContractDetail.set(false);
        if (this.selectedContract()?.id === contract.id) {
          this.detailError.set('No se pudo consultar el detalle del contrato.');
        }
      }
    });
  }

  getAdminTransitions(status: ContractStatus): UpdatableContractStatus[] {
    if (status === 'PENDIENTE') return ['CANCELADO'];
    if (status === 'ACTIVO') return ['FINALIZADO', 'CANCELADO'];
    return [];
  }

  getTransitionLabel(status: UpdatableContractStatus): string {
    return status === 'FINALIZADO' ? 'Finalizar' : 'Cancelar';
  }

  requestTransition(contract: Contract, status: UpdatableContractStatus): void {
    this.pendingTransition.set({ contract, status });
    this.selectedContract.set(null);
    this.error.set('');
    this.success.set('');
  }

  cancelTransition(): void {
    if (this.busyContractId() === null) {
      this.pendingTransition.set(null);
    }
  }

  confirmTransition(): void {
    const transition = this.pendingTransition();
    if (!transition || this.busyContractId() !== null) return;

    this.busyContractId.set(transition.contract.id);
    this.error.set('');
    this.contractService.updateStatus(
      transition.contract.id,
      transition.status
    ).subscribe({
      next: updated => {
        this.contracts.update(items =>
          items.map(item => item.id === updated.id ? updated : item)
        );
        this.success.set(
          transition.status === 'FINALIZADO'
            ? 'El contrato fue marcado como finalizado.'
            : 'El contrato fue cancelado.'
        );
        this.busyContractId.set(null);
        this.pendingTransition.set(null);
      },
      error: error => {
        this.busyContractId.set(null);
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 409
            ? 'El contrato cambió de estado. Actualiza la lista antes de continuar.'
            : error instanceof HttpErrorResponse && error.status === 403
              ? 'No tienes permiso para realizar esta transición.'
              : 'No se pudo actualizar el estado del contrato.'
        );
        this.pendingTransition.set(null);
      }
    });
  }

  formatStatus(status: ContractStatus): string {
    switch (status) {
      case 'PENDIENTE': return 'Pendiente';
      case 'ACTIVO': return 'Activo';
      case 'FINALIZADO': return 'Finalizado';
      case 'CANCELADO': return 'Cancelado';
    }
  }

  formatDate(date: string | null): string {
    if (!date) return 'Sin fecha de término';
    const value = new Date(date);
    return Number.isNaN(value.getTime())
      ? 'No disponible'
      : new Intl.DateTimeFormat('es-PE', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }).format(value);
  }

  formatSalary(salary: number): string {
    return new Intl.NumberFormat('es-PE', {
      maximumFractionDigits: 2
    }).format(salary);
  }

  private normalize(value: string): string {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
