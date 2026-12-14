export interface EmployerProfile {
  id: number;
  userId: number;
  employerType: string;
  companyName: string | null;
  ruc: string | null;
  description: string | null;
  address: string | null;
  location: string | null;
  updatedAt: string | null;
}

export interface EmployerProfileRequest {
  userId: number;
  employerType: string;
  companyName?: string;
  ruc?: string;
  description?: string;
  address?: string;
  location?: string;
}

export type EmployerProfileUpdateRequest = Omit<EmployerProfileRequest, 'userId'>;