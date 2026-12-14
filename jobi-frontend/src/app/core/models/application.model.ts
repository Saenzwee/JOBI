import { EmploymentType } from './job-offer.model';

export type ApplicationStatus =
  | 'PENDIENTE'
  | 'ACEPTADA'
  | 'RECHAZADA'
  | 'CANCELADA';

export type EmployerApplicationStatus = Extract<
  ApplicationStatus,
  'ACEPTADA' | 'RECHAZADA'
>;

export interface Application {
  id: number;
  workerId: number;
  workerFirstName: string;
  workerLastName: string;
  occupation: string;
  jobOfferId: number;
  jobTitle: string;
  companyName: string;
  employmentType: EmploymentType | null;
  skillsSnapshot: string | null;
  experienceSnapshot: string | null;
  availabilitySnapshot: string | null;
  cvAvailable: boolean;
  cvFileName: string | null;
  message: string | null;
  status: ApplicationStatus;
  applicationDate: string;
}

export interface ApplicationRequest {
  jobOfferId: number;
  message?: string;
  skills?: string;
  experience?: string;
  availability?: string;
}

export interface ApplicationStatusRequest {
  status: EmployerApplicationStatus;
}
