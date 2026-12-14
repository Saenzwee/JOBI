export type ContractStatus =
  | 'PENDIENTE'
  | 'ACTIVO'
  | 'FINALIZADO'
  | 'CANCELADO';

export type UpdatableContractStatus =
  | 'ACTIVO'
  | 'FINALIZADO'
  | 'CANCELADO';

export interface Contract {
  id: number;
  applicationId: number;

  workerId: number;
  workerFirstName: string;
  workerLastName: string;

  jobOfferId: number;
  jobTitle: string;
  companyName: string;

  startDate: string;
  endDate: string | null;

  salary: number;
  conditions: string | null;

  status: ContractStatus;
  createdAt: string;
}

export interface ContractRequest {
  applicationId: number;
  startDate: string;
  endDate?: string | null;
  salary: number;
  conditions?: string;
}

export interface ContractStatusRequest {
  status: UpdatableContractStatus;
}