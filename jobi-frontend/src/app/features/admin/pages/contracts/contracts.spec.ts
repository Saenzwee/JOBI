import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AdminContracts } from './contracts';

import {
  Contract,
  ContractStatus,
  UpdatableContractStatus
} from '../../../../core/models/contract.model';

import {
  ContractService
} from '../../../../core/services/contract.service';

describe('AdminContracts', () => {

  let component: AdminContracts;
  let fixture: ComponentFixture<AdminContracts>;

  let getContracts: ReturnType<typeof vi.fn>;
  let getContractById: ReturnType<typeof vi.fn>;
  let updateStatus: ReturnType<typeof vi.fn>;

  const pending: Contract = {
    id: 1,
    applicationId: 1,
    workerId: 3,
    workerFirstName: 'José Carlos',
    workerLastName: 'Quispe',
    jobOfferId: 1,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tecnología Apurímac',
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Trabajo a tiempo completo',
    status: 'PENDIENTE',
    createdAt: '2026-12-14T10:00:00'
  };

  const active: Contract = {
    ...pending,
    id: 2,
    applicationId: 2,
    workerId: 4,
    workerFirstName: 'María',
    workerLastName: 'Huamán',
    jobOfferId: 2,
    jobTitle: 'Diseñadora gráfica',
    companyName: 'Diseños del Sur',
    salary: 2200,
    endDate: null,
    conditions: null,
    status: 'ACTIVO'
  };

  const completed: Contract = {
    ...pending,
    id: 3,
    applicationId: 3,
    workerId: 5,
    workerFirstName: 'Luis',
    workerLastName: 'Torres',
    jobTitle: 'Asistente administrativo',
    companyName: 'Servicios Andinos',
    status: 'FINALIZADO'
  };

  const cancelled: Contract = {
    ...pending,
    id: 4,
    applicationId: 4,
    workerId: 6,
    workerFirstName: 'Ana',
    workerLastName: 'Flores',
    jobTitle: 'Contadora',
    companyName: 'Empresa Central',
    status: 'CANCELADO'
  };

  const contracts: Contract[] = [
    pending,
    active,
    completed,
    cancelled
  ];

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({ status })
    );
  }

  function query(selector: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(selector);
  }

  function text(selector: string): string {
    return query(selector)?.textContent?.trim() ?? '';
  }

  function button(
    label: string,
    selector = 'button'
  ): HTMLButtonElement {

    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll(selector)
    );

    const result = buttons.find(
      item => item.textContent?.trim() === label
    );

    if (!result) {
      throw new Error(`Boton no encontrado: ${label}`);
    }

    return result;
  }

  function rows(): HTMLTableRowElement[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll('tbody tr')
    );
  }

  function prepareTransition(
    contract: Contract = active,
    status: UpdatableContractStatus = 'FINALIZADO'
  ): void {
    component.contracts.set(contracts);
    component.requestTransition(contract, status);
  }

  beforeEach(async () => {

    getContracts = vi.fn().mockReturnValue(of(contracts));

    getContractById = vi.fn().mockReturnValue(of(pending));

    updateStatus = vi.fn().mockReturnValue(
      of({
        ...active,
        status: 'FINALIZADO'
      })
    );

    await TestBed.configureTestingModule({
      imports: [AdminContracts],
      providers: [
        {
          provide: ContractService,
          useValue: {
            getContracts,
            getContractById,
            updateStatus
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminContracts);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================
  // 1. ESTADO INICIAL
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize empty contracts', () => {
    expect(component.contracts()).toEqual([]);
    expect(component.filteredContracts()).toEqual([]);
  });

  it('should initialize loading and messages', () => {
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should initialize default filters', () => {
    expect(component.searchText()).toBe('');
    expect(component.statusFilter()).toBe('TODOS');
  });

  it('should initialize detail state', () => {
    expect(component.selectedContract()).toBeNull();
    expect(component.loadingContractDetail()).toBe(false);
    expect(component.detailError()).toBe('');
  });

  it('should initialize transition state', () => {
    expect(component.pendingTransition()).toBeNull();
    expect(component.busyContractId()).toBeNull();
  });

  // ==========================================
  // 2. CARGA DE CONTRATOS
  // ==========================================

  it('should load contracts on initialization', () => {

    const load = vi.spyOn(component, 'loadContracts');

    component.ngOnInit();

    expect(load).toHaveBeenCalledTimes(1);
    expect(getContracts).toHaveBeenCalledTimes(1);
  });

  it('should populate registered contracts', () => {

    component.loadContracts();

    expect(component.contracts()).toEqual(contracts);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should handle empty contract list', () => {

    getContracts.mockReturnValue(of([]));

    component.loadContracts();

    expect(component.contracts()).toEqual([]);
    expect(component.filteredContracts()).toEqual([]);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous listing error', () => {

    component.error.set('Error anterior');

    component.loadContracts();

    expect(component.error()).toBe('');
  });

  it('should remain loading while request is pending', () => {

    const response = new Subject<Contract[]>();

    getContracts.mockReturnValue(response);

    component.loading.set(false);
    component.loadContracts();

    expect(component.loading()).toBe(true);

    response.next(contracts);
    response.complete();

    expect(component.loading()).toBe(false);
    expect(component.contracts()).toEqual(contracts);
  });

  it('should handle forbidden contract listing', () => {

    getContracts.mockReturnValue(httpError(403));

    component.loadContracts();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No tienes permiso para consultar los contratos.'
    );
  });

  it.each([0, 400, 401, 404, 409, 500, 503])(
    'should handle listing error %i',
    status => {

      getContracts.mockReturnValue(httpError(status));

      component.loadContracts();

      expect(component.loading()).toBe(false);

      expect(component.error()).toBe(
        'No se pudieron cargar los contratos.'
      );
    }
  );

  it('should handle unexpected listing error', () => {

    getContracts.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.loadContracts();

    expect(component.loading()).toBe(false);

    expect(component.error()).toBe(
      'No se pudieron cargar los contratos.'
    );
  });

  it('should preserve contracts after failed refresh', () => {

    component.contracts.set(contracts);

    getContracts.mockReturnValue(httpError(500));

    component.loadContracts();

    expect(component.contracts()).toEqual(contracts);
    expect(component.error()).not.toBe('');
  });

  it('should recover after listing failure', () => {

    getContracts
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of(contracts));

    component.loadContracts();

    expect(component.error()).not.toBe('');

    component.loadContracts();

    expect(component.error()).toBe('');
    expect(component.contracts()).toEqual(contracts);
    expect(component.loading()).toBe(false);
  });

  // ==========================================
  // 3. BUSQUEDA DE CONTRATOS
  // ==========================================

  it.each([
    'José',
    'Jose',
    'JOSE',
    '  jose  ',
    'Carlos',
    'Quispe',
    'José Carlos Quispe',
    'Carlos Quispe',
    'Tecnología Apurímac',
    'tecnologia apurimac',
    'APURIMAC',
    'Desarrollador Java',
    'java'
  ])(
    'should find pending contract using %s',
    search => {

      component.contracts.set(contracts);
      component.setSearchText(search);

      expect(component.searchText()).toBe(search);
      expect(component.filteredContracts()).toEqual([pending]);
    }
  );

  it.each([
    'María',
    'maria',
    'HUAMAN',
    'María Huamán',
    'Diseñadora',
    'disenadora',
    'grafica',
    'Diseños del Sur'
  ])(
    'should find active contract using %s',
    search => {

      component.contracts.set(contracts);
      component.setSearchText(search);

      expect(component.filteredContracts()).toEqual([active]);
    }
  );

  it.each([
    'Luis',
    'Torres',
    'Asistente administrativo',
    'Servicios Andinos'
  ])(
    'should find completed contract using %s',
    search => {

      component.contracts.set(contracts);
      component.setSearchText(search);

      expect(component.filteredContracts())
        .toEqual([completed]);
    }
  );

  it.each([
    'Ana',
    'Flores',
    'Contadora',
    'Empresa Central'
  ])(
    'should find cancelled contract using %s',
    search => {

      component.contracts.set(contracts);
      component.setSearchText(search);

      expect(component.filteredContracts())
        .toEqual([cancelled]);
    }
  );

  it.each(['', ' ', '   ', '\t', '\n'])(
    'should return all contracts for blank search %s',
    search => {

      component.contracts.set(contracts);
      component.setSearchText(search);

      expect(component.filteredContracts())
        .toEqual(contracts);
    }
  );

  it('should return no results for unmatched search', () => {

    component.contracts.set(contracts);
    component.setSearchText('Contrato inexistente');

    expect(component.filteredContracts()).toEqual([]);
  });

  it('should search without additional backend request', () => {

    component.contracts.set(contracts);
    component.setSearchText('Java');

    expect(component.filteredContracts()).toEqual([pending]);
    expect(getContracts).not.toHaveBeenCalled();
  });

  // ==========================================
  // 4. FILTROS POR ESTADO
  // ==========================================

  it.each([
    ['TODOS', [1, 2, 3, 4]],
    ['PENDIENTE', [1]],
    ['ACTIVO', [2]],
    ['FINALIZADO', [3]],
    ['CANCELADO', [4]]
  ] as const)(
    'should filter contracts by status %s',
    (status, expectedIds) => {

      component.contracts.set(contracts);
      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe(status);

      expect(
        component.filteredContracts().map(item => item.id)
      ).toEqual(expectedIds);
    }
  );

  it.each([
    '',
    'INVALIDO',
    'activo',
    'pendiente',
    'RECHAZADO',
    'ACEPTADO',
    ' ACTIVO '
  ])(
    'should reject invalid status filter %s',
    status => {

      component.setStatusFilter('ACTIVO');
      component.setStatusFilter(status);

      expect(component.statusFilter()).toBe('ACTIVO');
    }
  );

  it('should combine search and status filters', () => {

    component.contracts.set(contracts);

    component.setSearchText('maria');
    component.setStatusFilter('ACTIVO');

    expect(component.filteredContracts()).toEqual([active]);
  });

  it('should exclude search match with different status', () => {

    component.contracts.set(contracts);

    component.setSearchText('jose');
    component.setStatusFilter('ACTIVO');

    expect(component.filteredContracts()).toEqual([]);
  });

  it('should restore all contracts after clearing filters', () => {

    component.contracts.set(contracts);

    component.setSearchText('maria');
    component.setStatusFilter('ACTIVO');

    component.setSearchText('');
    component.setStatusFilter('TODOS');

    expect(component.filteredContracts()).toEqual(contracts);
  });

  it('should not mutate original contracts when filtering', () => {

    component.contracts.set(contracts);
    component.setStatusFilter('CANCELADO');

    expect(component.filteredContracts()).toEqual([cancelled]);
    expect(component.contracts()).toEqual(contracts);
  });

  // ==========================================
  // 5. CONSULTA DE DETALLE
  // ==========================================

  it('should request selected contract details', () => {

    component.viewContract(pending);

    expect(getContractById).toHaveBeenCalledWith(1);

    expect(component.selectedContract()).toEqual(pending);
    expect(component.loadingContractDetail()).toBe(false);
  });

  it('should display contract while loading details', () => {

    const response = new Subject<Contract>();

    getContractById.mockReturnValue(response);

    component.viewContract(pending);

    expect(component.selectedContract()).toEqual(pending);
    expect(component.loadingContractDetail()).toBe(true);

    response.next(pending);
    response.complete();

    expect(component.loadingContractDetail()).toBe(false);
  });

  it('should replace selected contract with updated details', () => {

    const details: Contract = {
      ...pending,
      salary: 1800,
      conditions: 'Condiciones actualizadas'
    };

    getContractById.mockReturnValue(of(details));

    component.viewContract(pending);

    expect(component.selectedContract()).toEqual(details);
  });

  it('should clear previous detail error', () => {

    component.detailError.set('Error anterior');

    component.viewContract(pending);

    expect(component.detailError()).toBe('');
  });

  it.each([0, 400, 401, 403, 404, 409, 500, 503])(
    'should handle contract detail error %i',
    status => {

      getContractById.mockReturnValue(httpError(status));

      component.viewContract(pending);

      expect(component.loadingContractDetail()).toBe(false);

      expect(component.detailError()).toBe(
        'No se pudo consultar el detalle del contrato.'
      );
    }
  );

  it('should handle unexpected detail error', () => {

    getContractById.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.viewContract(pending);

    expect(component.detailError()).toBe(
      'No se pudo consultar el detalle del contrato.'
    );
  });

  it('should ignore outdated details for another contract', () => {

    const first = new Subject<Contract>();
    const second = new Subject<Contract>();

    getContractById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewContract(pending);
    component.viewContract(active);

    second.next(active);
    second.complete();

    first.next(pending);
    first.complete();

    expect(component.selectedContract()).toEqual(active);
  });

  it('should ignore outdated detail error', () => {

    const first = new Subject<Contract>();
    const second = new Subject<Contract>();

    getContractById
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);

    component.viewContract(pending);
    component.viewContract(active);

    second.next(active);
    second.complete();

    first.error(new HttpErrorResponse({ status: 500 }));

    expect(component.selectedContract()).toEqual(active);
    expect(component.detailError()).toBe('');
  });

  it('should not reopen closed detail after response', () => {

    const response = new Subject<Contract>();

    getContractById.mockReturnValue(response);

    component.viewContract(pending);
    component.selectedContract.set(null);

    response.next(pending);
    response.complete();

    expect(component.selectedContract()).toBeNull();
    expect(component.loadingContractDetail()).toBe(false);
  });

  it('should ignore detail error after closing modal', () => {

    const response = new Subject<Contract>();

    getContractById.mockReturnValue(response);

    component.viewContract(pending);
    component.selectedContract.set(null);

    response.error(new HttpErrorResponse({ status: 404 }));

    expect(component.selectedContract()).toBeNull();
    expect(component.detailError()).toBe('');
    expect(component.loadingContractDetail()).toBe(false);
  });

  // ==========================================
  // 6. TRANSICIONES PERMITIDAS
  // ==========================================

  it.each([
    ['PENDIENTE', ['CANCELADO']],
    ['ACTIVO', ['FINALIZADO', 'CANCELADO']],
    ['FINALIZADO', []],
    ['CANCELADO', []]
  ] as const)(
    'should return allowed admin transitions for %s',
    (status, expected) => {

      expect(component.getAdminTransitions(status))
        .toEqual(expected);
    }
  );

  it.each([
    ['FINALIZADO', 'Finalizar'],
    ['CANCELADO', 'Cancelar']
  ] as const)(
    'should format transition label %s',
    (status, expected) => {

      expect(component.getTransitionLabel(status))
        .toBe(expected);
    }
  );

  it('should request contract completion', () => {

    component.requestTransition(active, 'FINALIZADO');

    expect(component.pendingTransition()).toEqual({
      contract: active,
      status: 'FINALIZADO'
    });
  });

  it('should request pending contract cancellation', () => {

    component.requestTransition(pending, 'CANCELADO');

    expect(component.pendingTransition()).toEqual({
      contract: pending,
      status: 'CANCELADO'
    });
  });

  it('should close detail when requesting transition', () => {

    component.selectedContract.set(active);

    component.requestTransition(active, 'FINALIZADO');

    expect(component.selectedContract()).toBeNull();
  });

  it('should clear messages when requesting transition', () => {

    component.error.set('Error anterior');
    component.success.set('Operacion anterior');

    component.requestTransition(active, 'FINALIZADO');

    expect(component.error()).toBe('');
    expect(component.success()).toBe('');
  });

  it('should not update backend before confirmation', () => {

    component.requestTransition(active, 'FINALIZADO');

    expect(updateStatus).not.toHaveBeenCalled();
  });

  // ==========================================
  // 7. CANCELAR CONFIRMACION
  // ==========================================

  it('should cancel pending transition', () => {

    prepareTransition();

    component.cancelTransition();

    expect(component.pendingTransition()).toBeNull();
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('should allow cancelling without pending transition', () => {

    component.cancelTransition();

    expect(component.pendingTransition()).toBeNull();
  });

  it('should prevent cancelling during update', () => {

    prepareTransition();

    component.busyContractId.set(active.id);

    component.cancelTransition();

    expect(component.pendingTransition()).toEqual({
      contract: active,
      status: 'FINALIZADO'
    });
  });

  // ==========================================
  // 8. CONFIRMAR TRANSICIONES
  // ==========================================

  it('should ignore confirmation without transition', () => {

    component.confirmTransition();

    expect(updateStatus).not.toHaveBeenCalled();
    expect(component.busyContractId()).toBeNull();
  });

  it('should ignore confirmation while busy', () => {

    prepareTransition();

    component.busyContractId.set(active.id);

    component.confirmTransition();

    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('should send completion request', () => {

    prepareTransition();

    component.confirmTransition();

    expect(updateStatus).toHaveBeenCalledWith(
      active.id,
      'FINALIZADO'
    );
  });

  it.each([pending, active])(
    'should cancel contract $id',
    contract => {

      prepareTransition(contract, 'CANCELADO');

      const updated: Contract = {
        ...contract,
        status: 'CANCELADO'
      };

      updateStatus.mockReturnValue(of(updated));

      component.confirmTransition();

      expect(updateStatus).toHaveBeenCalledWith(
        contract.id,
        'CANCELADO'
      );

      expect(
        component.contracts().find(
          item => item.id === contract.id
        )
      ).toEqual(updated);

      expect(component.success()).toBe(
        'El contrato fue cancelado.'
      );
    }
  );

  it('should replace only updated contract', () => {

    prepareTransition();

    const updated: Contract = {
      ...active,
      status: 'FINALIZADO'
    };

    updateStatus.mockReturnValue(of(updated));

    component.confirmTransition();

    expect(component.contracts()).toEqual([
      pending,
      updated,
      completed,
      cancelled
    ]);
  });

  it('should preserve original contract object', () => {

    prepareTransition();

    component.confirmTransition();

    expect(active.status).toBe('ACTIVO');
  });

  it('should display completion success message', () => {

    prepareTransition();

    component.confirmTransition();

    expect(component.success()).toBe(
      'El contrato fue marcado como finalizado.'
    );
  });

  it('should clear busy state after successful update', () => {

    prepareTransition();

    component.confirmTransition();

    expect(component.busyContractId()).toBeNull();
    expect(component.pendingTransition()).toBeNull();
  });

  it('should clear previous error on confirmation', () => {

    prepareTransition();

    component.error.set('Error anterior');

    component.confirmTransition();

    expect(component.error()).toBe('');
  });

  it('should update filtered results after transition', () => {

    prepareTransition();

    component.setStatusFilter('ACTIVO');

    expect(component.filteredContracts()).toEqual([active]);

    component.confirmTransition();

    expect(component.filteredContracts()).toEqual([]);
  });

  it('should prevent simultaneous duplicate updates', () => {

    const response = new Subject<Contract>();

    updateStatus.mockReturnValue(response);

    prepareTransition();

    component.confirmTransition();
    component.confirmTransition();
    component.confirmTransition();

    expect(updateStatus).toHaveBeenCalledTimes(1);
    expect(component.busyContractId()).toBe(active.id);
    expect(component.pendingTransition()).not.toBeNull();

    response.next({
      ...active,
      status: 'FINALIZADO'
    });

    response.complete();

    expect(component.busyContractId()).toBeNull();
    expect(component.pendingTransition()).toBeNull();
  });

  // ==========================================
  // 9. ERRORES DE TRANSICION
  // ==========================================

  it('should handle conflict when contract changed status', () => {

    prepareTransition();

    updateStatus.mockReturnValue(httpError(409));

    component.confirmTransition();

    expect(component.error()).toBe(
      'El contrato cambió de estado. Actualiza la lista antes de continuar.'
    );

    expect(component.busyContractId()).toBeNull();
    expect(component.pendingTransition()).toBeNull();
  });

  it('should handle forbidden transition', () => {

    prepareTransition();

    updateStatus.mockReturnValue(httpError(403));

    component.confirmTransition();

    expect(component.error()).toBe(
      'No tienes permiso para realizar esta transición.'
    );

    expect(component.busyContractId()).toBeNull();
    expect(component.pendingTransition()).toBeNull();
  });

  it.each([0, 400, 401, 404, 422, 500, 503])(
    'should handle transition error %i',
    status => {

      prepareTransition();

      updateStatus.mockReturnValue(httpError(status));

      component.confirmTransition();

      expect(component.error()).toBe(
        'No se pudo actualizar el estado del contrato.'
      );

      expect(component.busyContractId()).toBeNull();
      expect(component.pendingTransition()).toBeNull();
    }
  );

  it('should handle unexpected transition error', () => {

    prepareTransition();

    updateStatus.mockReturnValue(
      throwError(() => new Error('Unexpected error'))
    );

    component.confirmTransition();

    expect(component.error()).toBe(
      'No se pudo actualizar el estado del contrato.'
    );

    expect(component.busyContractId()).toBeNull();
  });

  it('should preserve contract list after update failure', () => {

    prepareTransition();

    updateStatus.mockReturnValue(httpError(409));

    component.confirmTransition();

    expect(component.contracts()).toEqual(contracts);
    expect(component.success()).toBe('');
  });

  it('should allow retry after failed transition', () => {

    prepareTransition();

    updateStatus
      .mockReturnValueOnce(httpError(500))
      .mockReturnValueOnce(of({
        ...active,
        status: 'FINALIZADO'
      }));

    component.confirmTransition();

    expect(component.error()).not.toBe('');

    component.requestTransition(active, 'FINALIZADO');
    component.confirmTransition();

    expect(updateStatus).toHaveBeenCalledTimes(2);
    expect(component.error()).toBe('');

    expect(component.success()).toBe(
      'El contrato fue marcado como finalizado.'
    );
  });

  // ==========================================
  // 10. FORMATO DE ESTADOS
  // ==========================================

  it.each([
    ['PENDIENTE', 'Pendiente'],
    ['ACTIVO', 'Activo'],
    ['FINALIZADO', 'Finalizado'],
    ['CANCELADO', 'Cancelado']
  ] as const)(
    'should format status %s',
    (status, expected) => {

      expect(component.formatStatus(status))
        .toBe(expected);
    }
  );

  // ==========================================
  // 11. FORMATO DE FECHAS
  // ==========================================

  it.each([
    '2026-12-15',
    '2027-06-15',
    '2024-02-29',
    '2026-12-14T10:00:00',
    '2027-01-01T12:00:00'
  ])(
    'should format valid date %s',
    date => {

      const expected = new Intl.DateTimeFormat('es-PE', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(date));

      expect(component.formatDate(date)).toBe(expected);
    }
  );

  it.each([null, ''])(
    'should format missing date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('Sin fecha de término');
    }
  );

  it.each([
    'invalid',
    'fecha invalida',
    '2026-99-99',
    '---'
  ])(
    'should handle invalid date %s',
    date => {

      expect(component.formatDate(date))
        .toBe('No disponible');
    }
  );

  // ==========================================
  // 12. FORMATO DE REMUNERACION
  // ==========================================

  it.each([
    0,
    1,
    100,
    1500,
    2200,
    1500.5,
    1500.75,
    1500.789,
    1000000
  ])(
    'should format salary %s',
    salary => {

      const expected = new Intl.NumberFormat('es-PE', {
        maximumFractionDigits: 2
      }).format(salary);

      expect(component.formatSalary(salary))
        .toBe(expected);
    }
  );

  // ==========================================
  // 13. RENDERIZADO DEL LISTADO
  // ==========================================

  it('should render contracts administration heading', () => {

    fixture.detectChanges();

    expect(text('h1')).toBe('Contratos');
    expect(text('.page-eyebrow')).toBe('ADMINISTRACIÓN');
  });

  it('should render registered contracts table', () => {

    fixture.detectChanges();

    expect(rows()).toHaveLength(4);

    expect(rows()[0].textContent)
      .toContain('José Carlos Quispe');

    expect(rows()[1].textContent)
      .toContain('María Huamán');

    expect(rows()[2].textContent)
      .toContain('Luis Torres');

    expect(rows()[3].textContent)
      .toContain('Ana Flores');
  });

  it('should render employer and job information', () => {

    fixture.detectChanges();

    expect(rows()[0].textContent)
      .toContain(pending.companyName);

    expect(rows()[0].textContent)
      .toContain(pending.jobTitle);
  });

  it.each([
    ['pendiente', 'Pendiente'],
    ['activo', 'Activo'],
    ['finalizado', 'Finalizado'],
    ['cancelado', 'Cancelado']
  ])(
    'should render status badge %s',
    (status, expected) => {

      fixture.detectChanges();

      expect(text(`.status-${status}`)).toBe(expected);
    }
  );

  it('should render missing end date', () => {

    fixture.detectChanges();

    expect(rows()[1].textContent)
      .toContain('Sin fecha de término');
  });

  it('should render loading indicator', () => {

    const response = new Subject<Contract[]>();

    getContracts.mockReturnValue(response);

    fixture.detectChanges();

    expect(query('.spinner')).not.toBeNull();
    expect(button('Actualizar').disabled).toBe(true);

    response.next(contracts);
    response.complete();

    fixture.detectChanges();

    expect(query('.spinner')).toBeNull();
    expect(button('Actualizar').disabled).toBe(false);
  });

  it('should render empty contract list', () => {

    getContracts.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay contratos para mostrar');

    expect(query('table')).toBeNull();
  });

  it('should render listing error alert', () => {

    getContracts.mockReturnValue(httpError(403));

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'No tienes permiso para consultar los contratos.'
    );
  });

  it('should render successful operation alert', () => {

    fixture.detectChanges();

    component.success.set('Operacion exitosa');

    fixture.detectChanges();

    expect(text('.alert-success'))
      .toBe('Operacion exitosa');
  });

  it('should refresh contracts using button', () => {

    fixture.detectChanges();

    button('Actualizar').click();

    expect(getContracts).toHaveBeenCalledTimes(2);
  });

  // ==========================================
  // 14. FILTROS DESDE HTML
  // ==========================================

  it('should filter contracts using search input', () => {

    fixture.detectChanges();

    const input = query(
      'input[aria-label="Buscar contrato"]'
    ) as HTMLInputElement;

    input.value = 'maria';

    input.dispatchEvent(
      new Event('input', { bubbles: true })
    );

    fixture.detectChanges();

    expect(component.searchText()).toBe('maria');
    expect(component.filteredContracts()).toEqual([active]);
    expect(rows()).toHaveLength(1);
  });

  it('should filter contracts using status select', () => {

    fixture.detectChanges();

    const select = query(
      'select[aria-label="Filtrar por estado"]'
    ) as HTMLSelectElement;

    select.value = 'FINALIZADO';

    select.dispatchEvent(
      new Event('change', { bubbles: true })
    );

    fixture.detectChanges();

    expect(component.statusFilter()).toBe('FINALIZADO');
    expect(component.filteredContracts()).toEqual([completed]);
    expect(rows()).toHaveLength(1);
  });

  it('should render empty state after unmatched search', () => {

    fixture.detectChanges();

    component.setSearchText('Inexistente');

    fixture.detectChanges();

    expect(text('.empty-state h3'))
      .toBe('No hay contratos para mostrar');
  });

  // ==========================================
  // 15. BOTONES SEGUN ESTADO
  // ==========================================

  it.each([
    [0, ['Consultar', 'Cancelar']],
    [1, ['Consultar', 'Finalizar', 'Cancelar']],
    [2, ['Consultar']],
    [3, ['Consultar']]
  ] as const)(
    'should render correct actions for row %i',
    (index, expected) => {

      fixture.detectChanges();

      const actions = Array.from(
        rows()[index].querySelectorAll('button')
      ).map(item => item.textContent?.trim());

      expect(actions).toEqual(expected);
    }
  );

  it('should disable transition buttons while busy', () => {

    fixture.detectChanges();

    component.busyContractId.set(active.id);

    fixture.detectChanges();

    const actions = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.admin-table-actions .button-danger, ' +
        '.admin-table-actions .button-primary'
      )
    ) as HTMLButtonElement[];

    expect(actions).toHaveLength(3);

    expect(actions.every(item => item.disabled))
      .toBe(true);
  });

  // ==========================================
  // 16. MODAL DE DETALLE
  // ==========================================

  it('should open detail using consult button', () => {

    fixture.detectChanges();

    button('Consultar').click();

    fixture.detectChanges();

    expect(text('#admin-contract-title'))
      .toBe('Detalle del contrato');

    expect(text('.detail-grid'))
      .toContain('José Carlos Quispe');

    expect(text('.detail-grid'))
      .toContain(pending.companyName);
  });

  it('should render contract salary and conditions', () => {

    fixture.detectChanges();

    component.viewContract(pending);

    fixture.detectChanges();

    expect(text('.detail-grid')).toContain(
      component.formatSalary(pending.salary)
    );

    expect(text('.detail-grid'))
      .toContain(pending.conditions);
  });

  it('should render fallback for missing conditions', () => {

    fixture.detectChanges();

    getContractById.mockReturnValue(of(active));

    component.viewContract(active);

    fixture.detectChanges();

    expect(text('.detail-grid'))
      .toContain('Sin condiciones adicionales');
  });

  it('should render detail loading state', () => {

    fixture.detectChanges();

    const response = new Subject<Contract>();

    getContractById.mockReturnValue(response);

    component.viewContract(pending);

    fixture.detectChanges();

    expect(text('.modal-card'))
      .toContain('Cargando detalle...');

    expect(query('.detail-grid')).toBeNull();

    response.next(pending);
    response.complete();

    fixture.detectChanges();

    expect(query('.detail-grid')).not.toBeNull();
  });

  it('should render detail error', () => {

    fixture.detectChanges();

    getContractById.mockReturnValue(httpError(500));

    component.viewContract(pending);

    fixture.detectChanges();

    expect(text('.modal-card .alert-error')).toBe(
      'No se pudo consultar el detalle del contrato.'
    );

    expect(query('.detail-grid')).toBeNull();
  });

  it('should close detail using close button', () => {

    fixture.detectChanges();

    component.viewContract(pending);

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.selectedContract()).toBeNull();
    expect(query('#admin-contract-title')).toBeNull();
  });

  it('should close detail by clicking backdrop', () => {

    fixture.detectChanges();

    component.viewContract(pending);

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.selectedContract()).toBeNull();
  });

  it('should not close detail when clicking modal content', () => {

    fixture.detectChanges();

    component.viewContract(pending);

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.selectedContract()).toEqual(pending);
  });

  // ==========================================
  // 17. MODAL DE CONFIRMACION
  // ==========================================

  it('should open completion confirmation from HTML', () => {

    fixture.detectChanges();

    button('Finalizar').click();

    fixture.detectChanges();

    expect(component.pendingTransition()).toEqual({
      contract: active,
      status: 'FINALIZADO'
    });

    expect(text('#contract-transition-title'))
      .toBe('Confirmar cambio de estado');

    expect(text('.modal-card'))
      .toContain('¿Confirmas finalizar este contrato?');
  });

  it('should open cancellation confirmation from HTML', () => {

    fixture.detectChanges();

    button('Cancelar').click();

    fixture.detectChanges();

    expect(component.pendingTransition()).toEqual({
      contract: pending,
      status: 'CANCELADO'
    });

    expect(text('.modal-card'))
      .toContain('¿Confirmas cancelar este contrato?');
  });

  it('should close confirmation using return button', () => {

    fixture.detectChanges();

    component.requestTransition(active, 'FINALIZADO');

    fixture.detectChanges();

    button('Volver').click();

    fixture.detectChanges();

    expect(component.pendingTransition()).toBeNull();
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('should close confirmation using close button', () => {

    fixture.detectChanges();

    component.requestTransition(active, 'FINALIZADO');

    fixture.detectChanges();

    query('button[aria-label="Cerrar"]')?.click();

    fixture.detectChanges();

    expect(component.pendingTransition()).toBeNull();
  });

  it('should close confirmation by clicking backdrop', () => {

    fixture.detectChanges();

    component.requestTransition(active, 'FINALIZADO');

    fixture.detectChanges();

    query('.modal-backdrop')?.click();

    fixture.detectChanges();

    expect(component.pendingTransition()).toBeNull();
  });

  it('should preserve confirmation when clicking modal content', () => {

    fixture.detectChanges();

    component.requestTransition(active, 'FINALIZADO');

    fixture.detectChanges();

    query('.modal-card')?.click();

    expect(component.pendingTransition()).not.toBeNull();
  });

  it('should confirm completion using HTML button', () => {

    fixture.detectChanges();

    button('Finalizar').click();

    fixture.detectChanges();

    button('Confirmar').click();

    fixture.detectChanges();

    expect(updateStatus).toHaveBeenCalledWith(
      active.id,
      'FINALIZADO'
    );

    expect(component.pendingTransition()).toBeNull();

    expect(text('.alert-success')).toBe(
      'El contrato fue marcado como finalizado.'
    );
  });

  it('should confirm cancellation using HTML button', () => {

    fixture.detectChanges();

    updateStatus.mockReturnValue(of({
      ...pending,
      status: 'CANCELADO'
    }));

    button('Cancelar').click();

    fixture.detectChanges();

    button('Confirmar').click();

    fixture.detectChanges();

    expect(updateStatus).toHaveBeenCalledWith(
      pending.id,
      'CANCELADO'
    );

    expect(text('.alert-success')).toBe(
      'El contrato fue cancelado.'
    );
  });

  it('should render completion confirmation button style', () => {

    fixture.detectChanges();

    component.requestTransition(active, 'FINALIZADO');

    fixture.detectChanges();

    expect(
      button('Confirmar').classList.contains('button-primary')
    ).toBe(true);
  });

  it('should render cancellation confirmation button style', () => {

    fixture.detectChanges();

    component.requestTransition(pending, 'CANCELADO');

    fixture.detectChanges();

    expect(
      button('Confirmar').classList.contains('button-danger')
    ).toBe(true);
  });

  it('should disable confirmation controls while saving', () => {

    fixture.detectChanges();

    const response = new Subject<Contract>();

    updateStatus.mockReturnValue(response);

    component.requestTransition(active, 'FINALIZADO');
    component.confirmTransition();

    fixture.detectChanges();

    expect(button('Guardando...').disabled).toBe(true);
    expect(button('Volver').disabled).toBe(true);

    const close = query(
      'button[aria-label="Cerrar"]'
    ) as HTMLButtonElement;

    expect(close.disabled).toBe(true);

    query('.modal-backdrop')?.click();

    expect(component.pendingTransition()).not.toBeNull();

    response.next({
      ...active,
      status: 'FINALIZADO'
    });

    response.complete();

    fixture.detectChanges();

    expect(component.pendingTransition()).toBeNull();
    expect(query('#contract-transition-title')).toBeNull();
  });

  it('should render transition conflict error', () => {

    fixture.detectChanges();

    updateStatus.mockReturnValue(httpError(409));

    component.requestTransition(active, 'FINALIZADO');
    component.confirmTransition();

    fixture.detectChanges();

    expect(text('.alert-error')).toBe(
      'El contrato cambió de estado. Actualiza la lista antes de continuar.'
    );

    expect(query('#contract-transition-title')).toBeNull();
  });

});