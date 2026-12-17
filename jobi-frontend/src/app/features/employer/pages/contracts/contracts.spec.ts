import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmployerContracts } from './contracts';
import { EmployerContextService } from '../../services/employer-context.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { ContractService } from '../../../../core/services/contract.service';

import { Application } from '../../../../core/models/application.model';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';
import {
  Contract,
  ContractStatus,
  UpdatableContractStatus
} from '../../../../core/models/contract.model';

describe('EmployerContracts', () => {

  let component: EmployerContracts;
  let fixture: ComponentFixture<EmployerContracts>;

  const offer = {
    id: 1,
    employerId: 10,
    title: 'Desarrollador Java',
    status: 'ACTIVA',
    employmentType: 'FORMAL'
  } as EmployerJobOffer;

  const secondOffer = {
    ...offer,
    id: 2,
    title: 'Desarrollador Angular'
  } as EmployerJobOffer;

  const application = {
    id: 1,
    workerId: 3,
    jobOfferId: 1,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    jobTitle: 'Desarrollador Java',
    status: 'ACEPTADA',
    employmentType: 'FORMAL',
    applicationDate: '2026-12-14T10:00:00'
  } as Application;

  const secondApplication = {
    ...application,
    id: 2,
    workerId: 4,
    jobOfferId: 2,
    workerFirstName: 'Ana',
    workerLastName: 'Huaman'
  } as Application;

  const contract: Contract = {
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

  const secondContract: Contract = {
    ...contract,
    id: 2,
    applicationId: 2,
    workerId: 4,
    jobOfferId: 2,
    status: 'ACTIVO'
  };

  const contextService = {
    loadContext: vi.fn()
  };

  const applicationService = {
    getApplicationsByJobOffer: vi.fn()
  };

  const contractService = {
    getMyEmployerContracts: vi.fn(),
    createContract: vi.fn(),
    updateStatus: vi.fn()
  };

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({
        status,
        statusText: 'Error'
      })
    );
  }

  function genericError() {
    return throwError(() =>
      new Error('Error de prueba')
    );
  }

  function today(): string {
    const now = new Date();

    const month = String(
      now.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      now.getDate()
    ).padStart(2, '0');

    return `${now.getFullYear()}-${month}-${day}`;
  }

  function prepareValidForm(): void {

    component.offers.set([offer, secondOffer]);

    component.openCreateForm(application);

    component.form.setValue({
      startDate: '2026-12-15',
      endDate: '2027-06-15',
      salary: '1500',
      conditions: 'Tiempo completo'
    });

  }

  beforeEach(() => {

    vi.resetAllMocks();

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: [offer, secondOffer]
      })
    );

    applicationService.getApplicationsByJobOffer
      .mockImplementation((id: number) =>
        of(id === 1
          ? [application]
          : [secondApplication])
      );

    contractService.getMyEmployerContracts
      .mockReturnValue(of([contract]));

    contractService.createContract
      .mockReturnValue(of(contract));

    contractService.updateStatus
      .mockImplementation(
        (id: number, status: UpdatableContractStatus) =>
          of({
            ...contract,
            id,
            status
          })
      );

    TestBed.configureTestingModule({
      imports: [EmployerContracts],
      providers: [
        provideRouter([]),
        {
          provide: EmployerContextService,
          useValue: contextService
        },
        {
          provide: ApplicationService,
          useValue: applicationService
        },
        {
          provide: ContractService,
          useValue: contractService
        }
      ]
    });

    fixture = TestBed.createComponent(
      EmployerContracts
    );

    component = fixture.componentInstance;
    component.offers.set([offer, secondOffer]);
    component.applications.set([application, secondApplication]);

  });

  // ==========================================
  // INICIALIZACION
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the form with default values', () => {

    expect(component.form.getRawValue()).toEqual({
      startDate: today(),
      endDate: '',
      salary: '',
      conditions: ''
    });

  });

  it('should load contracts on initialization', () => {

    component.ngOnInit();

    expect(contextService.loadContext)
      .toHaveBeenCalledTimes(1);

    expect(contractService.getMyEmployerContracts)
      .toHaveBeenCalledTimes(1);

    expect(component.loading()).toBe(false);

  });

  // ==========================================
  // CARGA DE CONTRATOS
  // ==========================================

  it('should load employer offers', () => {

    component.loadContracts();

    expect(component.offers()).toEqual([
      offer,
      secondOffer
    ]);

  });

  it('should request applications for every offer', () => {

    component.loadContracts();

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledTimes(2);

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledWith(1);

    expect(
      applicationService.getApplicationsByJobOffer
    ).toHaveBeenCalledWith(2);

  });

  it('should combine applications from different offers', () => {

    component.loadContracts();

    expect(component.applications()).toEqual([
      application,
      secondApplication
    ]);

  });

  it('should load existing contracts', () => {

    component.loadContracts();

    expect(component.contracts()).toEqual([
      contract
    ]);

  });

  it('should handle employers without offers', () => {

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: []
      })
    );

    component.loadContracts();

    expect(component.offers()).toEqual([]);
    expect(component.applications()).toEqual([]);

    expect(
      applicationService.getApplicationsByJobOffer
    ).not.toHaveBeenCalled();

    expect(contractService.getMyEmployerContracts)
      .toHaveBeenCalledTimes(1);

    expect(component.loading()).toBe(false);

  });

  it('should handle empty application lists', () => {

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(of([]));

    component.loadContracts();

    expect(component.applications()).toEqual([]);

  });

  it('should handle empty contract lists', () => {

    contractService.getMyEmployerContracts
      .mockReturnValue(of([]));

    component.loadContracts();

    expect(component.contracts()).toEqual([]);

  });

  it('should clear previous loading errors', () => {

    component.error.set('Error anterior');

    component.loadContracts();

    expect(component.error()).toBe('');

  });

  it('should track loading progress', () => {

    const response = new Subject<Contract[]>();

    contractService.getMyEmployerContracts
      .mockReturnValue(response);

    component.loadContracts();

    expect(component.loading()).toBe(true);

    response.next([contract]);
    response.complete();

    expect(component.loading()).toBe(false);

    expect(component.contracts()).toEqual([
      contract
    ]);

  });

  const loadingErrors = [
    {
      status: 401,
      message: 'Tu sesión ha expirado. Inicia sesión nuevamente.'
    },
    {
      status: 403,
      message: 'No tienes permiso para consultar estos contratos.'
    },
    {
      status: 0,
      message: 'No se pudo establecer conexión con el servidor.'
    },
    {
      status: 500,
      message: 'No se pudieron cargar los contratos y postulaciones aceptadas.'
    }
  ];

  it.each(loadingErrors)(
    'should handle context HTTP error $status',
    ({ status, message }) => {

      contextService.loadContext.mockReturnValue(
        httpError(status)
      );

      component.loadContracts();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

      expect(
        contractService.getMyEmployerContracts
      ).not.toHaveBeenCalled();

    }
  );

  it.each(loadingErrors)(
    'should handle contract loading HTTP error $status',
    ({ status, message }) => {

      contractService.getMyEmployerContracts
        .mockReturnValue(httpError(status));

      component.loadContracts();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

    }
  );

  it.each(loadingErrors)(
    'should handle application loading HTTP error $status',
    ({ status, message }) => {

      applicationService.getApplicationsByJobOffer
        .mockReturnValue(httpError(status));

      component.loadContracts();

      expect(component.error()).toBe(message);
      expect(component.loading()).toBe(false);

    }
  );

  it('should handle generic context errors', () => {

    contextService.loadContext.mockReturnValue(
      genericError()
    );

    component.loadContracts();

    expect(component.error()).toBe(
      'No se pudieron cargar los contratos y postulaciones aceptadas.'
    );

    expect(component.loading()).toBe(false);

  });

  it('should handle generic contract loading errors', () => {

    contractService.getMyEmployerContracts
      .mockReturnValue(genericError());

    component.loadContracts();

    expect(component.error()).toBe(
      'No se pudieron cargar los contratos y postulaciones aceptadas.'
    );

    expect(component.loading()).toBe(false);

  });

  // ==========================================
  // POSTULACIONES ACEPTADAS
  // ==========================================

  it('should return only accepted applications', () => {

    component.applications.set([
      application,
      {
        ...application,
        id: 3,
        status: 'PENDIENTE'
      },
      {
        ...application,
        id: 4,
        status: 'RECHAZADA'
      },
      {
        ...application,
        id: 5,
        status: 'CANCELADA'
      }
    ]);

    expect(component.acceptedApplications())
      .toEqual([application]);

  });

  it('should return no accepted applications', () => {

    component.applications.set([
      {
        ...application,
        status: 'PENDIENTE'
      }
    ]);

    expect(component.acceptedApplications())
      .toEqual([]);

  });

  it('should exclude applications with existing contracts', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.contracts.set([contract]);

    expect(component.applicationsWithContract())
      .toEqual([secondApplication]);

  });

  it('should return accepted applications without contracts', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.contracts.set([]);

    expect(component.applicationsWithContract())
      .toEqual([
        application,
        secondApplication
      ]);

  });

  it('should return no available applications when all have contracts', () => {

    component.applications.set([
      application,
      secondApplication
    ]);

    component.contracts.set([
      contract,
      secondContract
    ]);

    expect(component.applicationsWithContract())
      .toEqual([]);

  });

  // ==========================================
  // FORMULARIO DE CREACION
  // ==========================================

  it('should open the contract creation form', () => {

    component.openCreateForm(application);

    expect(component.selectedApplication())
      .toEqual(application);

  });

  it('should reset previous form values', () => {

    component.form.setValue({
      startDate: '2026-01-01',
      endDate: '2026-02-01',
      salary: '2000',
      conditions: 'Condiciones anteriores'
    });

    component.openCreateForm(application);

    expect(component.form.getRawValue()).toEqual({
      startDate: today(),
      endDate: '',
      salary: '',
      conditions: ''
    });

  });

  it('should clear action errors when opening the form', () => {

    component.actionError.set('Error anterior');

    component.openCreateForm(application);

    expect(component.actionError()).toBe('');

  });

  it('should close the creation form', () => {

    component.openCreateForm(application);

    component.closeCreateForm();

    expect(component.selectedApplication())
      .toBeNull();

  });

  it('should prevent closing the form while saving', () => {

    component.openCreateForm(application);

    component.saving.set(true);

    component.closeCreateForm();

    expect(component.selectedApplication())
      .toEqual(application);

  });

  // ==========================================
  // VALIDACIONES
  // ==========================================

  it('should require a selected application', () => {

    component.createContract();
    component.confirmation.confirm();

    expect(component.actionError()).toBe(
      'Selecciona una postulación aceptada.'
    );

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it('should reject an invalid form', () => {

    component.openCreateForm(application);

    component.createContract();
    component.confirmation.confirm();

    expect(component.form.invalid).toBe(true);

    expect(component.form.controls.salary.touched)
      .toBe(true);

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it('should require a start date', () => {

    prepareValidForm();

    component.form.controls.startDate.setValue('');

    component.createContract();
    component.confirmation.confirm();

    expect(
      component.form.controls.startDate.hasError('required')
    ).toBe(true);

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it.each([
    '',
    '0',
    '-100',
    'abc',
    '1500.999',
    '100000000',
    '1e3',
    '1500,50',
    ' 1500 ',
    '0.001'
  ])('should reject invalid salary "%s"', salary => {

    prepareValidForm();

    component.form.controls.salary.setValue(salary);

    component.createContract();
    component.confirmation.confirm();

    expect(component.form.controls.salary.invalid)
      .toBe(true);

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it.each([
    '0.01',
    '1500',
    '1500.5',
    '1500.50',
    '99999999.99'
  ])('should accept valid salary "%s"', salary => {

    prepareValidForm();

    component.form.controls.salary.setValue(salary);

    expect(component.form.controls.salary.valid)
      .toBe(true);

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          salary: Number(salary)
        })
      );

  });

  it('should reject conditions exceeding 5000 characters', () => {

    prepareValidForm();

    component.form.controls.conditions
      .setValue('a'.repeat(5001));

    component.createContract();
    component.confirmation.confirm();

    expect(
      component.form.controls.conditions.hasError('maxlength')
    ).toBe(true);

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it('should accept conditions with 5000 characters', () => {

    prepareValidForm();

    component.form.controls.conditions
      .setValue('a'.repeat(5000));

    expect(component.form.valid).toBe(true);

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          conditions: 'a'.repeat(5000)
        })
      );

  });

  it('should reject an end date before the start date', () => {

    prepareValidForm();

    component.form.controls.endDate
      .setValue('2026-12-14');

    component.createContract();
    component.confirmation.confirm();

    expect(component.actionError()).toBe(
      'La fecha de término no puede ser anterior a la fecha de inicio.'
    );

    expect(contractService.createContract)
      .not.toHaveBeenCalled();

  });

  it('should accept equal start and end dates', () => {

    prepareValidForm();

    component.form.controls.endDate
      .setValue('2026-12-15');

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: '2026-12-15',
          endDate: '2026-12-15'
        })
      );

  });

  it.each(['2026-02-30', '2026-13-01', '2026-01-00', '2025-02-29', '15/12/2026', ' 2026-12-15', '2026-12-15 '])(
    'should reject impossible or malformed dates in either field: %s', date => {
      prepareValidForm();
      component.form.controls.startDate.setValue(date);
      component.createContract();
      component.confirmation.confirm();
      expect(component.form.controls.startDate.hasError('invalidDate')).toBe(true);
      expect(contractService.createContract).not.toHaveBeenCalled();

      component.form.controls.startDate.setValue('2026-12-15');
      component.form.controls.endDate.setValue(date);
      component.createContract();
      component.confirmation.confirm();
      expect(component.form.controls.endDate.hasError('invalidDate')).toBe(true);
      expect(contractService.createContract).not.toHaveBeenCalled();
    }
  );

  it('should revalidate date ordering when either date changes', () => {
    prepareValidForm();
    component.form.controls.endDate.setValue('2026-12-14');
    expect(component.form.hasError('endBeforeStart')).toBe(true);
    component.form.controls.startDate.setValue('2026-12-14');
    expect(component.form.hasError('endBeforeStart')).toBe(false);
    component.form.controls.startDate.setValue('2026-12-15');
    expect(component.form.hasError('endBeforeStart')).toBe(true);
    component.form.controls.endDate.setValue('2026-12-16');
    expect(component.form.valid).toBe(true);
  });

  it('should allow a valid leap day', () => {
    prepareValidForm();
    component.form.patchValue({ startDate: '2024-02-29', endDate: '2024-02-29' });
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({ startDate: '2024-02-29', endDate: '2024-02-29' })
    );
  });

  it.each([null, NaN, Infinity, 0, '0000000001', '1500\n'])(
    'should reject additional invalid salaries %s', salary => {
      prepareValidForm();
      component.form.controls.salary.setValue(salary);
      component.createContract();
      component.confirmation.confirm();
      expect(component.form.controls.salary.invalid).toBe(true);
      expect(contractService.createContract).not.toHaveBeenCalled();
    }
  );

  it('should submit a numeric salary correctly', () => {
    prepareValidForm();
    component.form.controls.salary.setValue(1250.5);
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({ salary: 1250.5 })
    );
  });

  it('should render field errors and clear them after correcting input', () => {
    contractService.getMyEmployerContracts.mockReturnValue(of([]));
    fixture.detectChanges();
    component.openCreateForm(application);
    fixture.detectChanges();

    const salary = fixture.nativeElement.querySelector('#salary') as HTMLInputElement;
    const startDate = fixture.nativeElement.querySelector('#startDate') as HTMLInputElement;
    const endDate = fixture.nativeElement.querySelector('#endDate') as HTMLInputElement;
    salary.value = '1e3';
    salary.dispatchEvent(new Event('input'));
    startDate.value = '2026-12-15';
    startDate.dispatchEvent(new Event('input'));
    endDate.value = '2026-12-14';
    endDate.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(salary.inputMode).toBe('decimal');
    expect(salary.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('#salary-error')?.textContent).toContain('dos decimales');
    expect(endDate.min).toBe('2026-12-15');
    expect(endDate.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('#endDate-error')?.textContent).toContain('posterior');
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).not.toHaveBeenCalled();

    salary.value = '1500.50';
    salary.dispatchEvent(new Event('input'));
    endDate.value = '2026-12-15';
    endDate.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(salary.getAttribute('aria-invalid')).toBe('false');
    expect(endDate.getAttribute('aria-invalid')).toBe('false');
    expect(fixture.nativeElement.querySelector('#salary-error')).toBeNull();
    expect(fixture.nativeElement.querySelector('#endDate-error')).toBeNull();
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({ salary: 1500.5, endDate: '2026-12-15' })
    );
  });

  it.each(['PENDIENTE', 'RECHAZADA', 'CANCELADA'] as const)(
    'should refuse to open or submit a non-accepted application (%s)', status => {
      const unavailable = { ...application, status };
      component.applications.set([unavailable]);
      component.openCreateForm(unavailable);
      expect(component.selectedApplication()).toBeNull();
      expect(component.actionError()).toContain('aceptada');

      component.selectedApplication.set(unavailable);
      component.form.controls.salary.setValue('1500');
      component.createContract();
      component.confirmation.confirm();
      expect(contractService.createContract).not.toHaveBeenCalled();
    }
  );

  it('should refuse an application outside the employer offers', () => {
    component.offers.set([secondOffer]);
    component.openCreateForm(application);
    expect(component.selectedApplication()).toBeNull();
    component.selectedApplication.set(application);
    component.form.controls.salary.setValue('1500');
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).not.toHaveBeenCalled();
  });

  it('should refuse an unknown application even if its status is accepted', () => {
    const unknown = { ...application, id: 999 };
    component.openCreateForm(unknown);
    expect(component.selectedApplication()).toBeNull();
    expect(component.actionError()).toContain('aceptada');
  });

  it('should refuse an application which already has a contract', () => {
    component.contracts.set([contract]);
    component.openCreateForm(application);
    expect(component.selectedApplication()).toBeNull();
    expect(component.actionError()).toContain('otro contrato');
  });

  it('should recheck application eligibility before sending the form', () => {
    prepareValidForm();
    component.contracts.set([contract]);
    component.createContract();
    component.confirmation.confirm();
    expect(component.actionError()).toContain('otro contrato');
    expect(contractService.createContract).not.toHaveBeenCalled();
  });

  it('should reject a newly cancelled application before sending the form', () => {
    prepareValidForm();
    component.applications.set([{ ...application, status: 'CANCELADA' }]);
    component.createContract();
    component.confirmation.confirm();
    expect(component.actionError()).toContain('aceptada');
    expect(contractService.createContract).not.toHaveBeenCalled();
  });

  it('should prevent repeated submission and switching candidates while saving', () => {
    prepareValidForm();
    const response = new Subject<Contract>();
    contractService.createContract.mockReturnValue(response);
    component.createContract();
    component.confirmation.confirm();
    component.createContract();
    component.confirmation.confirm();
    component.openCreateForm(secondApplication);
    expect(component.selectedApplication()).toEqual(application);
    expect(contractService.createContract).toHaveBeenCalledTimes(1);
    response.next(contract);
    response.complete();
    expect(component.saving()).toBe(false);
  });

  it('should reject a response for a different offer even if owned by the employer', () => {
    prepareValidForm();
    contractService.createContract.mockReturnValue(of({ ...contract, jobOfferId: secondOffer.id }));
    component.createContract();
    component.confirmation.confirm();
    expect(component.contracts()).toEqual([]);
    expect(component.actionError()).toContain('no coincide');
  });

  // ==========================================
  // CREACION DE CONTRATOS
  // ==========================================

  it('should create a contract with valid data', () => {

    prepareValidForm();

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith({
        applicationId: 1,
        startDate: '2026-12-15',
        endDate: '2027-06-15',
        salary: 1500,
        conditions: 'Tiempo completo'
      });

    expect(component.contracts()).toEqual([
      contract
    ]);

    expect(component.selectedApplication())
      .toBeNull();

    expect(component.success()).toBe(
      'El contrato se creó y quedó pendiente de aceptación.'
    );

    expect(component.saving()).toBe(false);

  });

  it('should create contracts without an end date', () => {

    prepareValidForm();

    component.form.controls.endDate.setValue('');

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith({
        applicationId: 1,
        startDate: '2026-12-15',
        salary: 1500,
        conditions: 'Tiempo completo'
      });

  });

  it('should create contracts without conditions', () => {

    prepareValidForm();

    component.form.controls.conditions.setValue('');

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith({
        applicationId: 1,
        startDate: '2026-12-15',
        endDate: '2027-06-15',
        salary: 1500
      });

  });

  it.each(['   ', ' Trabajo presencial', 'Trabajo presencial ', '\tTrabajo', 'Trabajo\n'])(
    'should reject conditions with edge whitespace %s', conditions => {
      prepareValidForm();
      component.form.controls.conditions.setValue(conditions);
      component.createContract();
      component.confirmation.confirm();
      expect(component.form.controls.conditions.hasError('edgeWhitespace')).toBe(true);
      expect(component.actionError()).toBe('Revisa los campos del formulario.');
      expect(contractService.createContract).not.toHaveBeenCalled();
    }
  );

  it('should allow multiline conditions with internal whitespace', () => {
    prepareValidForm();
    component.form.controls.conditions.setValue('Trabajo presencial\nHorario flexible');
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).toHaveBeenCalledWith(
      expect.objectContaining({ conditions: 'Trabajo presencial\nHorario flexible' })
    );
  });

  it('should omit all empty optional fields', () => {

    prepareValidForm();

    component.form.controls.endDate.setValue('');
    component.form.controls.conditions.setValue('');

    component.createContract();
    component.confirmation.confirm();

    expect(contractService.createContract)
      .toHaveBeenCalledWith({
        applicationId: 1,
        startDate: '2026-12-15',
        salary: 1500
      });

  });

  it('should prepend the new contract to existing contracts', () => {

    prepareValidForm();

    component.contracts.set([secondContract]);

    component.createContract();
    component.confirmation.confirm();

    expect(component.contracts()).toEqual([
      contract,
      secondContract
    ]);

  });

  it('should remove contracted applications from available candidates', () => {

    prepareValidForm();

    component.applications.set([
      application,
      secondApplication
    ]);

    component.createContract();
    component.confirmation.confirm();

    expect(component.applicationsWithContract())
      .toEqual([secondApplication]);

  });

  it('should reject contracts belonging to another employer offer', () => {

    prepareValidForm();

    contractService.createContract.mockReturnValue(
      of({
        ...contract,
        jobOfferId: 999
      })
    );

    component.createContract();
    component.confirmation.confirm();

    expect(component.contracts()).toEqual([]);

    expect(component.actionError()).toBe(
      'El servidor devolvió un contrato que no coincide con la postulación seleccionada. No se agregará.'
    );

    expect(component.saving()).toBe(false);

    expect(component.selectedApplication())
      .toEqual(application);

  });

  it('should reject contracts belonging to another application', () => {

    prepareValidForm();

    contractService.createContract.mockReturnValue(
      of({
        ...contract,
        applicationId: 999
      })
    );

    component.createContract();
    component.confirmation.confirm();

    expect(component.contracts()).toEqual([]);

    expect(component.actionError()).toBe(
      'El servidor devolvió un contrato que no coincide con la postulación seleccionada. No se agregará.'
    );

    expect(component.saving()).toBe(false);

  });

  it('should track the saving state', () => {

    prepareValidForm();

    const response = new Subject<Contract>();

    contractService.createContract
      .mockReturnValue(response);

    component.createContract();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);

    response.next(contract);
    response.complete();

    expect(component.saving()).toBe(false);

  });

  it('should clear previous action messages', () => {

    prepareValidForm();

    component.actionError.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<Contract>();

    contractService.createContract
      .mockReturnValue(response);

    component.createContract();
    component.confirmation.confirm();

    expect(component.actionError()).toBe('');
    expect(component.success()).toBe('');

    response.next(contract);
    response.complete();

  });

  it.each([
    {
      status: 409,
      message: 'La postulación debe estar aceptada y no tener otro contrato.'
    },
    {
      status: 400,
      message: 'Revisa las fechas y el salario ingresados.'
    },
    {
      status: 403,
      message: 'No se pudo crear el contrato. Inténtalo nuevamente.'
    },
    {
      status: 500,
      message: 'No se pudo crear el contrato. Inténtalo nuevamente.'
    }
  ])(
    'should handle contract creation HTTP error $status',
    ({ status, message }) => {

      prepareValidForm();

      contractService.createContract.mockReturnValue(
        httpError(status)
      );

      component.createContract();
      component.confirmation.confirm();

      expect(component.actionError()).toBe(message);
      expect(component.saving()).toBe(false);
      expect(component.success()).toBe('');
      expect(component.contracts()).toEqual([]);

      expect(component.selectedApplication())
        .toEqual(application);

    }
  );

  it('should handle generic creation errors', () => {

    prepareValidForm();

    contractService.createContract.mockReturnValue(
      genericError()
    );

    component.createContract();
    component.confirmation.confirm();

    expect(component.actionError()).toBe(
      'No se pudo crear el contrato. Inténtalo nuevamente.'
    );

    expect(component.saving()).toBe(false);

  });

  // ==========================================
  // ACTUALIZACION DE ESTADO
  // ==========================================

  it('should cancel a pending contract', () => {

    component.contracts.set([
      contract,
      secondContract
    ]);

    component.updateStatus(contract, 'CANCELADO');
    component.confirmation.confirm();

    expect(contractService.updateStatus)
      .toHaveBeenCalledWith(1, 'CANCELADO');

    expect(component.contracts()[0].status)
      .toBe('CANCELADO');

    expect(component.contracts()[1])
      .toEqual(secondContract);

    expect(component.success()).toBe(
      'El estado del contrato cambió a CANCELADO.'
    );

    expect(component.busyContractId()).toBeNull();

  });

  it('should finalize an active contract', () => {

    const activeContract: Contract = {
      ...contract,
      status: 'ACTIVO'
    };

    component.contracts.set([activeContract]);

    component.updateStatus(
      activeContract,
      'FINALIZADO'
    );
    component.confirmation.confirm();

    expect(contractService.updateStatus)
      .toHaveBeenCalledWith(1, 'FINALIZADO');

    expect(component.contracts()[0].status)
      .toBe('FINALIZADO');

    expect(component.success()).toBe(
      'El estado del contrato cambió a FINALIZADO.'
    );

  });

  it('should track status update progress', () => {

    const response = new Subject<Contract>();

    contractService.updateStatus
      .mockReturnValue(response);

    component.contracts.set([contract]);

    component.updateStatus(contract, 'CANCELADO');
    component.confirmation.confirm();

    expect(component.busyContractId()).toBe(1);

    response.next({
      ...contract,
      status: 'CANCELADO'
    });

    response.complete();

    expect(component.busyContractId()).toBeNull();

  });

  it('should clear previous status update messages', () => {

    component.actionError.set('Error anterior');
    component.success.set('Mensaje anterior');

    const response = new Subject<Contract>();

    contractService.updateStatus
      .mockReturnValue(response);

    component.updateStatus(contract, 'CANCELADO');
    component.confirmation.confirm();

    expect(component.actionError()).toBe('');
    expect(component.success()).toBe('');

    response.next({
      ...contract,
      status: 'CANCELADO'
    });

    response.complete();

  });

  it.each([
    {
      status: 403,
      message: 'El backend no autoriza esta transición para el empleador.'
    },
    {
      status: 409,
      message: 'El estado del contrato cambió o esta transición ya no está permitida.'
    },
    {
      status: 400,
      message: 'No se pudo actualizar el estado del contrato.'
    },
    {
      status: 500,
      message: 'No se pudo actualizar el estado del contrato.'
    }
  ])(
    'should handle status update HTTP error $status',
    ({ status, message }) => {

      component.contracts.set([contract]);

      contractService.updateStatus.mockReturnValue(
        httpError(status)
      );

      component.updateStatus(contract, 'CANCELADO');
      component.confirmation.confirm();

      expect(component.actionError()).toBe(message);

      expect(component.busyContractId()).toBeNull();

      expect(component.success()).toBe('');

      expect(component.contracts()).toEqual([
        contract
      ]);

    }
  );

  it('should handle generic status update errors', () => {

    contractService.updateStatus.mockReturnValue(
      genericError()
    );

    component.updateStatus(contract, 'CANCELADO');
    component.confirmation.confirm();

    expect(component.actionError()).toBe(
      'No se pudo actualizar el estado del contrato.'
    );

    expect(component.busyContractId()).toBeNull();

  });

  // ==========================================
  // TRANSICIONES PERMITIDAS
  // ==========================================

  const statuses: ContractStatus[] = [
    'PENDIENTE',
    'ACTIVO',
    'FINALIZADO',
    'CANCELADO'
  ];

  it.each(statuses)(
    'should determine cancellation permission for %s',
    status => {

      expect(component.canCancel({
        ...contract,
        status
      })).toBe(status === 'PENDIENTE');

    }
  );

  it.each(statuses)(
    'should determine finalization permission for %s',
    status => {

      expect(component.canFinalize({
        ...contract,
        status
      })).toBe(status === 'ACTIVO');

    }
  );

  // ==========================================
  // INFORMACION DE OFERTAS
  // ==========================================

  it('should return an existing offer title', () => {

    component.offers.set([
      offer,
      secondOffer
    ]);

    expect(component.getOfferTitle(2))
      .toBe('Desarrollador Angular');

  });

  it('should return a default title for unknown offers', () => {

    component.offers.set([offer]);

    expect(component.getOfferTitle(999))
      .toBe('Oferta laboral');

  });

  // ==========================================
  // FORMATEO DE NOMBRES
  // ==========================================

  it.each([
    ['Carlos Quispe', 'CQ'],
    ['  Carlos   Quispe  ', 'CQ'],
    ['Ana', 'A'],
    ['Juan Carlos Perez', 'JC'],
    ['ana huaman', 'AH'],
    ['', 'U'],
    ['   ', 'U']
  ])(
    'should generate initials for "%s"',
    (name, expected) => {

      expect(component.getInitials(name))
        .toBe(expected);

    }
  );

  // ==========================================
  // FORMATEO DE FECHAS
  // ==========================================

  it('should format valid contract dates', () => {

    const date = '2026-12-15';

    const expected = new Intl.DateTimeFormat(
      'es-PE',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }
    ).format(
      new Date('2026-12-15T00:00:00')
    );

    expect(component.formatDate(date))
      .toBe(expected);

  });

  it('should format dates containing time information', () => {

    const expected = new Intl.DateTimeFormat(
      'es-PE',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }
    ).format(
      new Date('2026-12-15T00:00:00')
    );

    expect(
      component.formatDate('2026-12-15T15:30:00')
    ).toBe(expected);

  });

  it('should handle contracts without an end date', () => {

    expect(component.formatDate(null))
      .toBe('Sin fecha de término');

  });

  it('should handle empty dates', () => {

    expect(component.formatDate(''))
      .toBe('Sin fecha de término');

  });

  it('should handle invalid dates', () => {

    expect(component.formatDate('invalid-date'))
      .toBe('Fecha no disponible');

  });


  it('should wait for confirmation before creating a contract', () => {
    prepareValidForm();
    const values = component.form.getRawValue();
    component.createContract();
    expect(contractService.createContract).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Crear contrato laboral?');
    component.confirmation.cancel();
    expect(component.form.getRawValue()).toEqual(values);
    expect(component.selectedApplication()).not.toBeNull();
    component.createContract();
    component.confirmation.confirm();
    expect(contractService.createContract).toHaveBeenCalledTimes(1);
  });

  it('should leave a contract unchanged if the cancellation prompt is dismissed', () => {
    component.contracts.set([contract]);
    component.updateStatus(contract, 'CANCELADO');
    expect(component.confirmation.prompt()?.danger).toBe(true);
    expect(contractService.updateStatus).not.toHaveBeenCalled();
    component.confirmation.cancel();
    expect(component.contracts()).toEqual([contract]);
    expect(contractService.updateStatus).not.toHaveBeenCalled();
  });

});