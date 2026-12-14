import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { Contracts } from './contracts';

import {
  Contract,
  ContractStatus
} from '../../../../core/models/contract.model';

import {
  ContractService
} from '../../../../core/services/contract.service';

describe('WorkerContracts', () => {

  let component: Contracts;

  const pendingContract: Contract = {
    id: 1,
    applicationId: 1,
    workerId: 3,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Tiempo completo',
    status: 'PENDIENTE',
    createdAt: '2026-12-14T10:00:00'
  };

  const activeContract: Contract = {
    ...pendingContract,
    id: 2,
    applicationId: 2,
    status: 'ACTIVO',
    createdAt: '2026-12-13T10:00:00'
  };

  const completedContract: Contract = {
    ...pendingContract,
    id: 3,
    applicationId: 3,
    status: 'FINALIZADO',
    createdAt: '2026-12-12T10:00:00'
  };

  const cancelledContract: Contract = {
    ...pendingContract,
    id: 4,
    applicationId: 4,
    status: 'CANCELADO',
    createdAt: '2026-12-11T10:00:00'
  };

  const allContracts: Contract[] = [
    pendingContract,
    activeContract,
    completedContract,
    cancelledContract
  ];

  const acceptedResponse: Contract = {
    ...pendingContract,
    status: 'ACTIVO'
  };

  const cancelledResponse: Contract = {
    ...pendingContract,
    status: 'CANCELADO'
  };

  const contractServiceMock = {
    getMyWorkerContracts: vi.fn(),
    acceptContract: vi.fn(),
    cancelContract: vi.fn()
  };

  function httpError(status: number): HttpErrorResponse {
    return new HttpErrorResponse({
      status,
      statusText: 'Error de prueba'
    });
  }

  function prepareAction(
    action: 'ACEPTAR' | 'CANCELAR' = 'ACEPTAR'
  ): void {

    component.loadContracts();

    component.requestAction(
      pendingContract,
      action
    );
  }

  beforeEach(async () => {

    vi.resetAllMocks();

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([...allContracts]));

    contractServiceMock.acceptContract
      .mockReturnValue(of(acceptedResponse));

    contractServiceMock.cancelContract
      .mockReturnValue(of(cancelledResponse));

    await TestBed.configureTestingModule({
      imports: [Contracts],
      providers: [
        provideRouter([]),
        {
          provide: ContractService,
          useValue: contractServiceMock
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(Contracts);

    component = fixture.componentInstance;
  });

  // ==========================================
  // 1. INICIALIZACIÓN
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with an empty contract list', () => {
    expect(component.contracts()).toEqual([]);
  });

  it('should initialize with loading enabled', () => {
    expect(component.loading()).toBe(true);
  });

  it('should initialize without processing', () => {
    expect(component.processing()).toBe(false);
  });

  it('should initialize without messages', () => {
    expect(component.error()).toBe('');
    expect(component.actionError()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should initialize with the all contracts filter', () => {
    expect(component.filter()).toBe('TODOS');
  });

  it('should initialize without a selected contract', () => {
    expect(component.selectedContract()).toBeNull();
  });

  it('should initialize without action confirmation', () => {
    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
  });

  it('should load contracts on initialization', () => {

    component.ngOnInit();

    expect(
      contractServiceMock.getMyWorkerContracts
    ).toHaveBeenCalledTimes(1);

    expect(component.contracts()).toEqual(allContracts);
  });

  // ==========================================
  // 2. INDICADORES
  // ==========================================

  it('should initialize all counters with zero', () => {

    expect(component.total()).toBe(0);
    expect(component.pending()).toBe(0);
    expect(component.active()).toBe(0);
    expect(component.completed()).toBe(0);
    expect(component.cancelled()).toBe(0);
  });

  it('should count all contracts', () => {

    component.contracts.set(allContracts);

    expect(component.total()).toBe(4);
  });

  it('should count pending contracts', () => {

    component.contracts.set(allContracts);

    expect(component.pending()).toBe(1);
  });

  it('should count active contracts', () => {

    component.contracts.set(allContracts);

    expect(component.active()).toBe(1);
  });

  it('should count completed contracts', () => {

    component.contracts.set(allContracts);

    expect(component.completed()).toBe(1);
  });

  it('should count cancelled contracts', () => {

    component.contracts.set(allContracts);

    expect(component.cancelled()).toBe(1);
  });

  it('should count multiple pending contracts', () => {

    component.contracts.set([
      pendingContract,
      {
        ...pendingContract,
        id: 5
      },
      activeContract
    ]);

    expect(component.pending()).toBe(2);
    expect(component.total()).toBe(3);
  });

  it('should recalculate counters after contract changes', () => {

    component.contracts.set([pendingContract]);

    expect(component.pending()).toBe(1);
    expect(component.active()).toBe(0);

    component.contracts.set([acceptedResponse]);

    expect(component.pending()).toBe(0);
    expect(component.active()).toBe(1);
  });

  const statuses: ContractStatus[] = [
    'PENDIENTE',
    'ACTIVO',
    'FINALIZADO',
    'CANCELADO'
  ];

  it.each(statuses)(
    'should count contracts with status %s',
    status => {

      component.contracts.set(allContracts);

      expect(component.countByStatus(status)).toBe(1);
    }
  );

  it.each(statuses)(
    'should return zero without contracts for status %s',
    status => {

      expect(component.countByStatus(status)).toBe(0);
    }
  );

  // ==========================================
  // 3. FILTROS
  // ==========================================

  it('should expose five contract filters', () => {

    expect(component.filters).toEqual([
      { value: 'TODOS', label: 'Todos' },
      { value: 'PENDIENTE', label: 'Pendientes' },
      { value: 'ACTIVO', label: 'Activos' },
      { value: 'FINALIZADO', label: 'Finalizados' },
      { value: 'CANCELADO', label: 'Cancelados' }
    ]);
  });

  it('should count all contracts using the all filter', () => {

    component.contracts.set(allContracts);

    expect(component.countByFilter('TODOS')).toBe(4);
  });

  it.each(statuses)(
    'should count contracts using filter %s',
    status => {

      component.contracts.set(allContracts);

      expect(component.countByFilter(status)).toBe(1);
    }
  );

  it('should return an empty filtered list initially', () => {

    expect(component.filteredContracts()).toEqual([]);
  });

  it('should display all contracts by default', () => {

    component.contracts.set(allContracts);

    expect(component.filteredContracts())
      .toEqual(allContracts);
  });

  it.each(statuses)(
    'should filter contracts by status %s',
    status => {

      component.contracts.set(allContracts);

      component.changeFilter(status);

      expect(component.filter()).toBe(status);

      expect(component.filteredContracts()).toEqual(
        allContracts.filter(item => item.status === status)
      );
    }
  );

  it('should return an empty list without matching contracts', () => {

    component.contracts.set([pendingContract]);

    component.changeFilter('ACTIVO');

    expect(component.filteredContracts()).toEqual([]);
  });

  it('should restore all contracts after changing the filter', () => {

    component.contracts.set(allContracts);

    component.changeFilter('ACTIVO');

    expect(component.filteredContracts()).toHaveLength(1);

    component.changeFilter('TODOS');

    expect(component.filteredContracts()).toHaveLength(4);
  });

  it('should sort contracts from newest to oldest', () => {

    component.contracts.set([
      cancelledContract,
      activeContract,
      completedContract,
      pendingContract
    ]);

    expect(component.filteredContracts()).toEqual([
      pendingContract,
      activeContract,
      completedContract,
      cancelledContract
    ]);
  });

  it('should sort contracts within the selected status', () => {

    const newerContract: Contract = {
      ...pendingContract,
      id: 5,
      createdAt: '2026-12-15T10:00:00'
    };

    component.contracts.set([
      pendingContract,
      activeContract,
      newerContract
    ]);

    component.changeFilter('PENDIENTE');

    expect(component.filteredContracts()).toEqual([
      newerContract,
      pendingContract
    ]);
  });

  it('should not modify the original contract order', () => {

    const original = [
      cancelledContract,
      pendingContract,
      activeContract
    ];

    component.contracts.set(original);

    component.filteredContracts();

    expect(component.contracts()).toEqual([
      cancelledContract,
      pendingContract,
      activeContract
    ]);
  });

  // ==========================================
  // 4. CARGA DE CONTRATOS
  // ==========================================

  it('should load worker contracts successfully', () => {

    component.loadContracts();

    expect(component.contracts()).toEqual(allContracts);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle an empty contract list', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([]));

    component.loadContracts();

    expect(component.contracts()).toEqual([]);
    expect(component.total()).toBe(0);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous loading errors', () => {

    component.error.set('Error anterior');

    component.loadContracts();

    expect(component.error()).toBe('');
  });

  it('should track contract loading progress', () => {

    const response = new Subject<Contract[]>();

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(response.asObservable());

    component.loadContracts();

    expect(component.loading()).toBe(true);

    response.next(allContracts);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.contracts()).toEqual(allContracts);
  });

  it('should prevent loading while processing an action', () => {

    component.processing.set(true);

    component.loadContracts();

    expect(
      contractServiceMock.getMyWorkerContracts
    ).not.toHaveBeenCalled();
  });

  it('should replace previous contracts when reloading', () => {

    component.loadContracts();

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([activeContract]));

    component.loadContracts();

    expect(component.contracts()).toEqual([
      activeContract
    ]);
  });

  it('should preserve the selected contract after reloading', () => {

    component.selectedContract.set(pendingContract);

    component.loadContracts();

    expect(component.selectedContract())
      .toEqual(pendingContract);
  });

  it('should update selected contract information after reloading', () => {

    component.selectedContract.set(pendingContract);

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([acceptedResponse]));

    component.loadContracts();

    expect(component.selectedContract())
      .toEqual(acceptedResponse);
  });

  it('should clear selected contract if it no longer exists', () => {

    component.selectedContract.set(pendingContract);

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of([activeContract]));

    component.loadContracts();

    expect(component.selectedContract()).toBeNull();
  });

  it('should handle forbidden contract loading', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(
        throwError(() => httpError(403))
      );

    component.loadContracts();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar estos contratos.'
    );
  });

  it.each([400, 401, 404, 409, 422, 500, 0])(
    'should handle contract loading HTTP error %i',
    status => {

      contractServiceMock.getMyWorkerContracts
        .mockReturnValue(
          throwError(() => httpError(status))
        );

      component.loadContracts();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar tus contratos. Inténtalo nuevamente.'
      );
    }
  );

  it('should handle generic loading errors', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(
        throwError(() => new Error('Error inesperado'))
      );

    component.loadContracts();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar tus contratos. Inténtalo nuevamente.'
    );
  });

  it('should preserve existing contracts when reloading fails', () => {

    component.loadContracts();

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.loadContracts();

    expect(component.contracts()).toEqual(allContracts);
  });

  it('should recover after a failed contract request', () => {

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(
        throwError(() => httpError(500))
      );

    component.loadContracts();

    expect(component.error()).not.toBe('');

    contractServiceMock.getMyWorkerContracts
      .mockReturnValue(of(allContracts));

    component.loadContracts();

    expect(component.error()).toBe('');
    expect(component.contracts()).toEqual(allContracts);
  });

  // ==========================================
  // 5. DETALLES DEL CONTRATO
  // ==========================================

  it('should open contract details', () => {

    component.viewDetails(pendingContract);

    expect(component.selectedContract())
      .toEqual(pendingContract);
  });

  it('should replace the selected contract', () => {

    component.viewDetails(pendingContract);
    component.viewDetails(activeContract);

    expect(component.selectedContract())
      .toEqual(activeContract);
  });

  it('should prevent opening details while processing', () => {

    component.processing.set(true);

    component.viewDetails(pendingContract);

    expect(component.selectedContract()).toBeNull();
  });

  it('should preserve selected details while processing', () => {

    component.selectedContract.set(pendingContract);
    component.processing.set(true);

    component.viewDetails(activeContract);

    expect(component.selectedContract())
      .toEqual(pendingContract);
  });

  it('should close contract details', () => {

    component.viewDetails(pendingContract);

    component.closeDetails();

    expect(component.selectedContract()).toBeNull();
  });

  it('should prevent closing details while processing', () => {

    component.selectedContract.set(pendingContract);
    component.processing.set(true);

    component.closeDetails();

    expect(component.selectedContract())
      .toEqual(pendingContract);
  });

  // ==========================================
  // 6. SOLICITUD DE ACCIONES
  // ==========================================

  it('should request contract acceptance', () => {

    prepareAction('ACEPTAR');

    expect(component.contractConfirmation())
      .toEqual(pendingContract);

    expect(component.selectedAction()).toBe('ACEPTAR');
  });

  it('should request contract cancellation', () => {

    prepareAction('CANCELAR');

    expect(component.contractConfirmation())
      .toEqual(pendingContract);

    expect(component.selectedAction()).toBe('CANCELAR');
  });

  it('should close details when requesting an action', () => {

    component.loadContracts();

    component.viewDetails(pendingContract);

    component.requestAction(
      pendingContract,
      'ACEPTAR'
    );

    expect(component.selectedContract()).toBeNull();
  });

  it('should clear previous messages when requesting an action', () => {

    component.loadContracts();

    component.actionError.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.requestAction(
      pendingContract,
      'ACEPTAR'
    );

    expect(component.actionError()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should not execute a request before confirmation', () => {

    prepareAction('ACEPTAR');

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();

    expect(
      contractServiceMock.cancelContract
    ).not.toHaveBeenCalled();
  });

  const nonPendingContracts = [
    activeContract,
    completedContract,
    cancelledContract
  ];

  it.each(nonPendingContracts)(
    'should prevent accepting a $status contract',
    contract => {

      component.loadContracts();

      component.requestAction(contract, 'ACEPTAR');

      expect(component.contractConfirmation()).toBeNull();
      expect(component.selectedAction()).toBeNull();
    }
  );

  it.each(nonPendingContracts)(
    'should prevent cancelling a $status contract',
    contract => {

      component.loadContracts();

      component.requestAction(contract, 'CANCELAR');

      expect(component.contractConfirmation()).toBeNull();
      expect(component.selectedAction()).toBeNull();
    }
  );

  it('should prevent requesting an action while loading', () => {

    component.loading.set(true);

    component.requestAction(
      pendingContract,
      'ACEPTAR'
    );

    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
  });

  it('should prevent requesting an action while processing', () => {

    component.loadContracts();
    component.processing.set(true);

    component.requestAction(
      pendingContract,
      'ACEPTAR'
    );

    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
  });

  // ==========================================
  // 7. CIERRE DE CONFIRMACIÓN
  // ==========================================

  it('should close the action confirmation', () => {

    prepareAction();

    component.closeConfirmation();

    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
  });

  it('should clear action errors when closing confirmation', () => {

    prepareAction();

    component.actionError.set('Error anterior');

    component.closeConfirmation();

    expect(component.actionError()).toBe('');
  });

  it('should prevent closing confirmation while processing', () => {

    prepareAction();

    component.processing.set(true);

    component.closeConfirmation();

    expect(component.contractConfirmation())
      .toEqual(pendingContract);

    expect(component.selectedAction()).toBe('ACEPTAR');
  });

  it('should not execute actions when confirmation is cancelled', () => {

    prepareAction();

    component.closeConfirmation();

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();

    expect(
      contractServiceMock.cancelContract
    ).not.toHaveBeenCalled();
  });

  // ==========================================
  // 8. VALIDACIONES DE CONFIRMACIÓN
  // ==========================================

  it('should prevent confirmation without a contract', () => {

    component.selectedAction.set('ACEPTAR');

    component.confirmAction();

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();
  });

  it('should prevent confirmation without an action', () => {

    component.contractConfirmation.set(pendingContract);

    component.confirmAction();

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();

    expect(
      contractServiceMock.cancelContract
    ).not.toHaveBeenCalled();
  });

  it('should prevent confirmation while processing', () => {

    prepareAction();

    component.processing.set(true);

    component.confirmAction();

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();
  });

  it.each(nonPendingContracts)(
    'should prevent confirming an action for status $status',
    contract => {

      component.contractConfirmation.set(contract);
      component.selectedAction.set('ACEPTAR');

      component.confirmAction();

      expect(
        contractServiceMock.acceptContract
      ).not.toHaveBeenCalled();
    }
  );

  // ==========================================
  // 9. ACEPTACIÓN DE CONTRATOS
  // ==========================================

  it('should accept a pending contract', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(
      contractServiceMock.acceptContract
    ).toHaveBeenCalledWith(pendingContract.id);

    expect(
      contractServiceMock.cancelContract
    ).not.toHaveBeenCalled();
  });

  it('should update the accepted contract status', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(
      component.contracts().find(
        item => item.id === pendingContract.id
      )
    ).toEqual(acceptedResponse);
  });

  it('should preserve other contracts after acceptance', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(component.contracts()).toEqual([
      acceptedResponse,
      activeContract,
      completedContract,
      cancelledContract
    ]);
  });

  it('should update counters after accepting a contract', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(component.pending()).toBe(0);
    expect(component.active()).toBe(2);
    expect(component.total()).toBe(4);
  });

  it('should display a successful acceptance message', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(component.success()).toBe(
      'Has aceptado el contrato correctamente.'
    );
  });

  it('should close confirmation after accepting a contract', () => {

    prepareAction('ACEPTAR');

    component.confirmAction();

    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
    expect(component.processing()).toBe(false);
  });

  it('should track acceptance processing state', () => {

    prepareAction('ACEPTAR');

    const response = new Subject<Contract>();

    contractServiceMock.acceptContract
      .mockReturnValue(response.asObservable());

    component.confirmAction();

    expect(component.processing()).toBe(true);

    response.next(acceptedResponse);
    response.complete();

    expect(component.processing()).toBe(false);
  });

  it('should prevent duplicated acceptance requests', () => {

    prepareAction('ACEPTAR');

    const response = new Subject<Contract>();

    contractServiceMock.acceptContract
      .mockReturnValue(response.asObservable());

    component.confirmAction();
    component.confirmAction();

    expect(
      contractServiceMock.acceptContract
    ).toHaveBeenCalledTimes(1);

    response.next(acceptedResponse);
    response.complete();
  });

  it('should remove accepted contracts from the pending filter', () => {

    prepareAction('ACEPTAR');

    component.changeFilter('PENDIENTE');

    expect(component.filteredContracts()).toHaveLength(1);

    component.confirmAction();

    expect(component.filteredContracts()).toEqual([]);
  });

  // ==========================================
  // 10. CANCELACIÓN DE CONTRATOS
  // ==========================================

  it('should cancel a pending contract', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(
      contractServiceMock.cancelContract
    ).toHaveBeenCalledWith(pendingContract.id);

    expect(
      contractServiceMock.acceptContract
    ).not.toHaveBeenCalled();
  });

  it('should update the cancelled contract status', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(
      component.contracts().find(
        item => item.id === pendingContract.id
      )
    ).toEqual(cancelledResponse);
  });

  it('should preserve other contracts after cancellation', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(component.contracts()).toEqual([
      cancelledResponse,
      activeContract,
      completedContract,
      cancelledContract
    ]);
  });

  it('should update counters after cancelling a contract', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(component.pending()).toBe(0);
    expect(component.cancelled()).toBe(2);
    expect(component.total()).toBe(4);
  });

  it('should display a successful cancellation message', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(component.success()).toBe(
      'El contrato ha sido cancelado correctamente.'
    );
  });

  it('should close confirmation after cancelling a contract', () => {

    prepareAction('CANCELAR');

    component.confirmAction();

    expect(component.contractConfirmation()).toBeNull();
    expect(component.selectedAction()).toBeNull();
    expect(component.processing()).toBe(false);
  });

  it('should track cancellation processing state', () => {

    prepareAction('CANCELAR');

    const response = new Subject<Contract>();

    contractServiceMock.cancelContract
      .mockReturnValue(response.asObservable());

    component.confirmAction();

    expect(component.processing()).toBe(true);

    response.next(cancelledResponse);
    response.complete();

    expect(component.processing()).toBe(false);
  });

  it('should prevent duplicated cancellation requests', () => {

    prepareAction('CANCELAR');

    const response = new Subject<Contract>();

    contractServiceMock.cancelContract
      .mockReturnValue(response.asObservable());

    component.confirmAction();
    component.confirmAction();

    expect(
      contractServiceMock.cancelContract
    ).toHaveBeenCalledTimes(1);

    response.next(cancelledResponse);
    response.complete();
  });

  it('should remove cancelled contracts from the pending filter', () => {

    prepareAction('CANCELAR');

    component.changeFilter('PENDIENTE');

    component.confirmAction();

    expect(component.filteredContracts()).toEqual([]);
  });

  // ==========================================
  // 11. ERRORES DURANTE LAS ACCIONES
  // ==========================================

  const actions = [
    'ACEPTAR',
    'CANCELAR'
  ] as const;

  describe.each(actions)(
    'Contract action %s',
    action => {

      function getActionMock() {

        return action === 'ACEPTAR'
          ? contractServiceMock.acceptContract
          : contractServiceMock.cancelContract;
      }

      it('should clear previous action errors', () => {

        prepareAction(action);

        component.actionError.set('Error anterior');

        const response = new Subject<Contract>();

        getActionMock().mockReturnValue(
          response.asObservable()
        );

        component.confirmAction();

        expect(component.actionError()).toBe('');

        response.next(
          action === 'ACEPTAR'
            ? acceptedResponse
            : cancelledResponse
        );

        response.complete();
      });

      it('should handle HTTP 409 and reload updated contracts', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(409))
        );

        contractServiceMock.getMyWorkerContracts
          .mockReturnValue(of([acceptedResponse]));

        component.confirmAction();

        expect(component.processing()).toBe(false);
        expect(component.contractConfirmation()).toBeNull();
        expect(component.selectedAction()).toBeNull();

        expect(
          contractServiceMock.getMyWorkerContracts
        ).toHaveBeenCalledTimes(2);

        expect(component.contracts()).toEqual([
          acceptedResponse
        ]);

        expect(component.actionError()).toBe(
          'El estado del contrato ha cambiado. Revisa la información actualizada.'
        );
      });

      it('should handle HTTP 403 without reloading contracts', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(403))
        );

        component.confirmAction();

        expect(component.processing()).toBe(false);

        expect(component.actionError()).toBe(
          'No tienes permiso para realizar esta operación.'
        );

        expect(component.contractConfirmation())
          .toEqual(pendingContract);

        expect(component.selectedAction()).toBe(action);

        expect(
          contractServiceMock.getMyWorkerContracts
        ).toHaveBeenCalledTimes(1);

        expect(component.contracts()).toEqual(allContracts);
      });

      it('should handle HTTP 404 and reload available contracts', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(404))
        );

        contractServiceMock.getMyWorkerContracts
          .mockReturnValue(of([
            activeContract,
            completedContract,
            cancelledContract
          ]));

        component.confirmAction();

        expect(component.processing()).toBe(false);
        expect(component.contractConfirmation()).toBeNull();
        expect(component.selectedAction()).toBeNull();

        expect(
          contractServiceMock.getMyWorkerContracts
        ).toHaveBeenCalledTimes(2);

        expect(component.actionError()).toBe(
          'El contrato ya no está disponible.'
        );

        expect(component.contracts()).toHaveLength(3);
      });

      it.each([400, 401, 422, 500, 0])(
        'should handle action HTTP error %i',
        status => {

          prepareAction(action);

          getActionMock().mockReturnValue(
            throwError(() => httpError(status))
          );

          component.confirmAction();

          expect(component.processing()).toBe(false);

          expect(component.actionError()).toBe(
            'No se pudo completar la operación. Inténtalo nuevamente.'
          );

          expect(component.contractConfirmation())
            .toEqual(pendingContract);

          expect(component.selectedAction()).toBe(action);

          expect(component.contracts()).toEqual(
            allContracts
          );

          expect(component.success()).toBe('');
        }
      );

      it('should handle generic action errors', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => new Error('Error inesperado'))
        );

        component.confirmAction();

        expect(component.processing()).toBe(false);

        expect(component.actionError()).toBe(
          'No se pudo completar la operación. Inténtalo nuevamente.'
        );
      });

      it('should allow retrying after an action failure', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(500))
        );

        component.confirmAction();

        expect(component.actionError()).not.toBe('');

        getActionMock().mockReturnValue(
          of(
            action === 'ACEPTAR'
              ? acceptedResponse
              : cancelledResponse
          )
        );

        component.confirmAction();

        expect(component.actionError()).toBe('');
        expect(component.success()).not.toBe('');
        expect(component.processing()).toBe(false);
        expect(component.contractConfirmation()).toBeNull();
      });

      it('should preserve the contract status after a failed action', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(500))
        );

        component.confirmAction();

        expect(component.pending()).toBe(1);

        expect(
          component.contracts().find(
            item => item.id === pendingContract.id
          )?.status
        ).toBe('PENDIENTE');
      });

      it('should handle a failed reload after a conflict', () => {

        prepareAction(action);

        getActionMock().mockReturnValue(
          throwError(() => httpError(409))
        );

        contractServiceMock.getMyWorkerContracts
          .mockReturnValue(
            throwError(() => httpError(500))
          );

        component.confirmAction();

        expect(component.processing()).toBe(false);
        expect(component.loading()).toBe(false);

        expect(component.error()).toBe(
          'No se pudieron cargar tus contratos. Inténtalo nuevamente.'
        );

        expect(component.actionError()).toBe(
          'El estado del contrato ha cambiado. Revisa la información actualizada.'
        );
      });

    }
  );

  // ==========================================
  // 12. INICIALES
  // ==========================================

  it.each([
    ['Carlos Quispe', 'CQ'],
    ['Tech Apurimac', 'TA'],
    ['  Carlos   Quispe  ', 'CQ'],
    ['Ana', 'A'],
    ['Juan Carlos Perez', 'JC'],
    ['ana huaman', 'AH'],
    ['José Pérez', 'JP'],
    ['Ángel Ñahui', 'ÁÑ'],
    ['', 'J'],
    ['   ', 'J'],
    ['Carlos\tQuispe', 'CQ'],
    ['Carlos\nQuispe', 'CQ']
  ])(
    'should generate initials for %j',
    (name, expected) => {

      expect(component.getInitials(name)).toBe(expected);
    }
  );

  // ==========================================
  // 13. FORMATO DE IDENTIFICADORES
  // ==========================================

  it.each([
    [0, '000'],
    [1, '001'],
    [9, '009'],
    [10, '010'],
    [99, '099'],
    [100, '100'],
    [999, '999'],
    [1000, '1000'],
    [12345, '12345']
  ])(
    'should format contract identifier %i',
    (id, expected) => {

      expect(component.formatId(id)).toBe(expected);
    }
  );

  // ==========================================
  // 14. FORMATO DE ESTADOS
  // ==========================================

  const statusLabels: [ContractStatus, string][] = [
    ['PENDIENTE', 'Pendiente'],
    ['ACTIVO', 'Activo'],
    ['FINALIZADO', 'Finalizado'],
    ['CANCELADO', 'Cancelado']
  ];

  it.each(statusLabels)(
    'should format contract status %s',
    (status, expected) => {

      expect(component.formatStatus(status))
        .toBe(expected);
    }
  );

  it('should preserve an unknown runtime status', () => {

    expect(
      component.formatStatus(
        'DESCONOCIDO' as ContractStatus
      )
    ).toBe('DESCONOCIDO');
  });

  // ==========================================
  // 15. DESCRIPCIONES DE ESTADOS
  // ==========================================

  const statusDescriptions: [
    ContractStatus,
    string
  ][] = [
    [
      'PENDIENTE',
      'Este contrato está esperando tu aceptación.'
    ],
    [
      'ACTIVO',
      'Has aceptado las condiciones de este contrato.'
    ],
    [
      'FINALIZADO',
      'Este contrato ha concluido.'
    ],
    [
      'CANCELADO',
      'Este contrato ha sido cancelado.'
    ]
  ];

  it.each(statusDescriptions)(
    'should describe contract status %s',
    (status, expected) => {

      expect(
        component.getStatusDescription(status)
      ).toBe(expected);
    }
  );

  // ==========================================
  // 16. DURACIÓN DEL CONTRATO
  // ==========================================

  it('should return indefinite duration without an end date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        endDate: null
      })
    ).toBe('Indeterminada');
  });

  it('should return indefinite duration for an empty end date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        endDate: ''
      })
    ).toBe('Indeterminada');
  });

  const durationCases = [
    {
      startDate: '2026-12-15',
      endDate: '2026-12-15',
      expected: 'Mismo día'
    },
    {
      startDate: '2026-12-15',
      endDate: '2026-12-16',
      expected: '1 día'
    },
    {
      startDate: '2026-12-15',
      endDate: '2026-12-17',
      expected: '2 días'
    },
    {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      expected: '30 días'
    },
    {
      startDate: '2026-12-31',
      endDate: '2027-01-01',
      expected: '1 día'
    },
    {
      startDate: '2028-02-28',
      endDate: '2028-03-01',
      expected: '2 días'
    },
    {
      startDate: '2027-02-28',
      endDate: '2027-03-01',
      expected: '1 día'
    },
    {
      startDate: '2026-01-01',
      endDate: '2027-01-01',
      expected: '365 días'
    },
    {
      startDate: '2026-12-15',
      endDate: '2027-06-15',
      expected: '182 días'
    }
  ];

  it.each(durationCases)(
    'should calculate duration from $startDate to $endDate',
    ({ startDate, endDate, expected }) => {

      expect(
        component.getDuration({
          ...pendingContract,
          startDate,
          endDate
        })
      ).toBe(expected);
    }
  );

  it('should reject an end date before the start date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        startDate: '2026-12-15',
        endDate: '2026-12-14'
      })
    ).toBe('No disponible');
  });

  it('should handle an invalid start date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        startDate: 'invalid-date'
      })
    ).toBe('No disponible');
  });

  it('should handle an invalid end date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        endDate: 'invalid-date'
      })
    ).toBe('No disponible');
  });

  it('should handle two invalid dates', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        startDate: 'invalid-start',
        endDate: 'invalid-end'
      })
    ).toBe('No disponible');
  });

  it('should handle an empty start date', () => {

    expect(
      component.getDuration({
        ...pendingContract,
        startDate: ''
      })
    ).toBe('No disponible');
  });

  // ==========================================
  // 17. MENSAJES
  // ==========================================

  it('should close success messages', () => {

    component.success.set('Operación exitosa');

    component.closeMessage();

    expect(component.success()).toBe('');
  });

  it('should close action error messages', () => {

    component.actionError.set('Error de operación');

    component.closeMessage();

    expect(component.actionError()).toBe('');
  });

  it('should clear both action messages', () => {

    component.success.set('Operación exitosa');
    component.actionError.set('Error de operación');

    component.closeMessage();

    expect(component.success()).toBe('');
    expect(component.actionError()).toBe('');
  });

  it('should preserve loading errors when closing action messages', () => {

    component.error.set('Error de carga');
    component.actionError.set('Error de operación');

    component.closeMessage();

    expect(component.error()).toBe('Error de carga');
    expect(component.actionError()).toBe('');
  });

});