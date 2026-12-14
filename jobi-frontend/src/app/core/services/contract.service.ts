import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ContractsApiService } from '../api/generated/api/contracts.service';

import { ContractResponse } from '../api/generated/model/contractResponse';

import {
  Contract,
  ContractStatus,
  ContractRequest,
  UpdatableContractStatus,
  ContractStatusRequest
} from '../models/contract.model';

@Injectable({
  providedIn: 'root'
})
export class ContractService {

  private readonly api = inject(ContractsApiService);

  getMyWorkerContracts(): Observable<Contract[]> {

  return this.api.listMyWorkerContracts().pipe(
    map(contracts =>
      contracts.map(contract => this.toContract(contract))
    )
  );

  }

  getMyEmployerContracts(): Observable<Contract[]> {

  return this.api.listMyEmployerContracts().pipe(
    map(contracts =>
      contracts.map(contract => this.toContract(contract))
    )
  );

  }

  getContracts(): Observable<Contract[]> {

  return this.api.listContracts().pipe(
    map(contracts =>
      contracts.map(contract => this.toContract(contract))
    )
  );

  }

  getContractById(id: number): Observable<Contract> {

    return this.api.findContractById(
      { id },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toContract(response))
    );

  }

  getContractByApplication(
    applicationId: number
  ): Observable<Contract> {

    return this.api.findContractByApplicationId(
      { applicationId },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toContract(response))
    );

  }

  createContract(
    request: ContractRequest
  ): Observable<Contract> {

    return this.api.createContract(
      {
        contractRequest: {
          ...request,
          endDate: request.endDate ?? undefined
        }
      },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toContract(response))
    );

  }

  updateStatus(
    id: number,
    status: UpdatableContractStatus
  ): Observable<Contract> {

    const request: ContractStatusRequest = {
      status
    };

    return this.api.updateContractStatus(
      {
        id,
        contractStatusRequest: request
      },
      'body',
      false,
      { httpHeaderAccept: 'application/json' }
    ).pipe(
      map(response => this.toContract(response))
    );

  }

  acceptContract(id: number): Observable<Contract> {

    return this.updateStatus(id, 'ACTIVO');

  }

  cancelContract(id: number): Observable<Contract> {

    return this.updateStatus(id, 'CANCELADO');

  }

  completeContract(id: number): Observable<Contract> {

    return this.updateStatus(id, 'FINALIZADO');

  }

  private toContract(
    response: ContractResponse
  ): Contract {

    if (
      response.id == null ||
      response.applicationId == null ||
      response.workerId == null ||
      response.jobOfferId == null ||
      response.startDate == null ||
      response.salary == null ||
      response.createdAt == null ||
      !this.isValidStatus(response.status)
    ) {
      throw new Error('La información del contrato está incompleta.');
    }

    return {
      id: response.id,
      applicationId: response.applicationId,
      workerId: response.workerId,
      workerFirstName: response.workerFirstName ?? '',
      workerLastName: response.workerLastName ?? '',
      jobOfferId: response.jobOfferId,
      jobTitle: response.jobTitle ?? '',
      companyName: response.companyName ?? '',
      startDate: response.startDate,
      endDate: response.endDate ?? null,
      salary: response.salary,
      conditions: response.conditions ?? null,
      status: response.status,
      createdAt: response.createdAt
    };

  }

  private isValidStatus(
    status: string | undefined
  ): status is ContractStatus {

    return status === 'PENDIENTE' ||
      status === 'ACTIVO' ||
      status === 'FINALIZADO' ||
      status === 'CANCELADO';

  }

}