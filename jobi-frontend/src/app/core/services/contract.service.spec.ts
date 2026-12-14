import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { firstValueFrom } from 'rxjs';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { ContractService } from './contract.service';
import { ContractRequest } from '../models/contract.model';

describe('ContractService', () => {

  let service: ContractService;
  let http: HttpTestingController;

  const contract = {
    id: 1,
    applicationId: 2,
    workerId: 3,
    workerFirstName: 'Carlos',
    workerLastName: 'Quispe',
    jobOfferId: 4,
    jobTitle: 'Desarrollador Java',
    companyName: 'Tech Apurimac',
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Trabajo presencial',
    status: 'ACTIVO',
    createdAt: '2026-12-14T10:00:00'
  };

  const contractRequest: ContractRequest = {
    applicationId: 2,
    startDate: '2026-12-15',
    endDate: '2027-06-15',
    salary: 1500,
    conditions: 'Trabajo presencial'
  };

  beforeEach(() => {

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ContractService);
    http = TestBed.inject(HttpTestingController);

  });

  afterEach(() => {
    http.verify();
  });

  function expectRequest(
    method: string,
    path: string
  ) {
    return http.expectOne(request =>
      request.method === method &&
      request.url.endsWith(path)
    );
  }

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should list worker contracts', async () => {

    const result = firstValueFrom(
      service.getMyWorkerContracts()
    );

    expectRequest(
      'GET',
      '/api/contratos/me/worker'
    ).flush([contract]);

    expect(await result).toEqual([contract]);

  });

  it('should list employer contracts', async () => {

    const result = firstValueFrom(
      service.getMyEmployerContracts()
    );

    expectRequest(
      'GET',
      '/api/contratos/me/employer'
    ).flush([contract]);

    expect(await result).toEqual([contract]);

  });

  it('should list all contracts', async () => {

    const result = firstValueFrom(
      service.getContracts()
    );

    expectRequest(
      'GET',
      '/api/contratos'
    ).flush([contract]);

    expect(await result).toEqual([contract]);

  });

  it('should handle an empty contract list', async () => {

    const result = firstValueFrom(
      service.getContracts()
    );

    expectRequest(
      'GET',
      '/api/contratos'
    ).flush([]);

    expect(await result).toEqual([]);

  });

  it('should find a contract by id', async () => {

    const result = firstValueFrom(
      service.getContractById(1)
    );

    expectRequest(
      'GET',
      '/api/contratos/1'
    ).flush(contract);

    expect(await result).toEqual(contract);

  });

  it('should find a contract by application', async () => {

    const result = firstValueFrom(
      service.getContractByApplication(2)
    );

    expectRequest(
      'GET',
      '/api/contratos/application/2'
    ).flush(contract);

    expect(await result).toEqual(contract);

  });

  it('should create a contract', async () => {

    const result = firstValueFrom(
      service.createContract(contractRequest)
    );

    const request = expectRequest(
      'POST',
      '/api/contratos'
    );

    expect(request.request.body)
      .toEqual(contractRequest);

    request.flush(contract);

    expect(await result).toEqual(contract);

  });

  it('should create a contract without end date', async () => {

    const result = firstValueFrom(
      service.createContract({
        ...contractRequest,
        endDate: null
      })
    );

    const request = expectRequest(
      'POST',
      '/api/contratos'
    );

    expect(request.request.body.endDate)
      .toBeUndefined();

    request.flush({
      ...contract,
      endDate: null
    });

    expect((await result).endDate).toBeNull();

  });

  it('should update contract status', async () => {

    const result = firstValueFrom(
      service.updateStatus(1, 'ACTIVO')
    );

    const request = expectRequest(
      'PUT',
      '/api/contratos/1/status'
    );

    expect(request.request.body).toEqual({
      status: 'ACTIVO'
    });

    request.flush(contract);

    expect((await result).status).toBe('ACTIVO');

  });

  it('should accept a contract', async () => {

    const result = firstValueFrom(
      service.acceptContract(1)
    );

    const request = expectRequest(
      'PUT',
      '/api/contratos/1/status'
    );

    expect(request.request.body).toEqual({
      status: 'ACTIVO'
    });

    request.flush(contract);

    expect((await result).status).toBe('ACTIVO');

  });

  it('should cancel a contract', async () => {

    const result = firstValueFrom(
      service.cancelContract(1)
    );

    const request = expectRequest(
      'PUT',
      '/api/contratos/1/status'
    );

    expect(request.request.body).toEqual({
      status: 'CANCELADO'
    });

    request.flush({
      ...contract,
      status: 'CANCELADO'
    });

    expect((await result).status)
      .toBe('CANCELADO');

  });

  it('should complete a contract', async () => {

    const result = firstValueFrom(
      service.completeContract(1)
    );

    const request = expectRequest(
      'PUT',
      '/api/contratos/1/status'
    );

    expect(request.request.body).toEqual({
      status: 'FINALIZADO'
    });

    request.flush({
      ...contract,
      status: 'FINALIZADO'
    });

    expect((await result).status)
      .toBe('FINALIZADO');

  });

  it.each([
    'PENDIENTE',
    'ACTIVO',
    'FINALIZADO',
    'CANCELADO'
  ])('should accept valid status %s', async status => {

    const result = firstValueFrom(
      service.getContractById(1)
    );

    expectRequest(
      'GET',
      '/api/contratos/1'
    ).flush({
      ...contract,
      status
    });

    expect((await result).status).toBe(status);

  });

  it('should map missing optional fields', async () => {

    const result = firstValueFrom(
      service.getContractById(1)
    );

    expectRequest(
      'GET',
      '/api/contratos/1'
    ).flush({
      id: 1,
      applicationId: 2,
      workerId: 3,
      jobOfferId: 4,
      startDate: '2026-12-15',
      salary: 1500,
      status: 'ACTIVO',
      createdAt: '2026-12-14T10:00:00'
    });

    expect(await result).toEqual({
      id: 1,
      applicationId: 2,
      workerId: 3,
      workerFirstName: '',
      workerLastName: '',
      jobOfferId: 4,
      jobTitle: '',
      companyName: '',
      startDate: '2026-12-15',
      endDate: null,
      salary: 1500,
      conditions: null,
      status: 'ACTIVO',
      createdAt: '2026-12-14T10:00:00'
    });

  });

  it.each([
    'id',
    'applicationId',
    'workerId',
    'jobOfferId',
    'startDate',
    'salary',
    'createdAt',
    'status'
  ])('should reject missing field %s', async field => {

    const result = firstValueFrom(
      service.getContractById(1)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del contrato está incompleta.'
      );

    expectRequest(
      'GET',
      '/api/contratos/1'
    ).flush({
      ...contract,
      [field]: null
    });

    await assertion;

  });

  it('should reject an invalid contract status', async () => {

    const result = firstValueFrom(
      service.getContractById(1)
    );

    const assertion = expect(result)
      .rejects.toThrow(
        'La información del contrato está incompleta.'
      );

    expectRequest(
      'GET',
      '/api/contratos/1'
    ).flush({
      ...contract,
      status: 'DESCONOCIDO'
    });

    await assertion;

  });

  it('should propagate contract not found errors', async () => {

    const result = firstValueFrom(
      service.getContractById(999)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 404 });

    expectRequest(
      'GET',
      '/api/contratos/999'
    ).flush(
      { message: 'Contrato no encontrado' },
      {
        status: 404,
        statusText: 'Not Found'
      }
    );

    await assertion;

  });

  it('should propagate duplicate contract errors', async () => {

    const result = firstValueFrom(
      service.createContract(contractRequest)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 409 });

    expectRequest(
      'POST',
      '/api/contratos'
    ).flush(
      { message: 'El contrato ya existe' },
      {
        status: 409,
        statusText: 'Conflict'
      }
    );

    await assertion;

  });

  it('should propagate invalid status transition errors', async () => {

    const result = firstValueFrom(
      service.acceptContract(1)
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 409 });

    expectRequest(
      'PUT',
      '/api/contratos/1/status'
    ).flush(
      { message: 'Transición no permitida' },
      {
        status: 409,
        statusText: 'Conflict'
      }
    );

    await assertion;

  });

  it('should propagate authorization errors', async () => {

    const result = firstValueFrom(
      service.getContracts()
    );

    const assertion = expect(result)
      .rejects.toMatchObject({ status: 403 });

    expectRequest(
      'GET',
      '/api/contratos'
    ).flush(
      {},
      {
        status: 403,
        statusText: 'Forbidden'
      }
    );

    await assertion;

  });

});