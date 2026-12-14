export type EmploymentType = 'FORMAL' | 'INFORMAL';

export interface JobOfferSearchParams {
  keyword?: string;
  category?: string;
  location?: string;
  modality?: string;
  employmentType?: EmploymentType;
  minSalary?: number;
  maxSalary?: number;
  availability?: string;
  salaryType?: string;
  unclassified?: boolean;
}

export interface JobOffer {

  id: number;
  employerId: number;
  companyName: string;
  title: string;
  description: string;
  category: string;
  location: string;
  modality: string;
  employmentType: EmploymentType | null;
  availability: string | null;
  salary: number | null;
  salaryType: string | null;
  publishedAt: string;
  deadline: string | null;
  status: string;

}

export interface EmployerJobOffer {
  id: number;
  employerId: number;
  companyName: string | null;
  title: string;
  description: string;
  category: string;
  location: string;
  modality: string;
  employmentType: EmploymentType | null;
  availability: string | null;
  salary: number | null;
  salaryType: string | null;
  publishedAt: string;
  deadline: string | null;
  status: string;
}

export interface JobOfferRequest {
  employerId: number;
  title: string;
  description: string;
  category: string;
  location: string;
  modality: string;
  employmentType: EmploymentType;
  availability?: string;
  salary?: number;
  salaryType?: string;
  deadline?: string;
}
export type JobOfferStatus = 'ACTIVA' | 'PAUSADA' | 'CERRADA';

export interface JobOfferUpdateRequest {
  title: string;
  description: string;
  category: string;
  location: string;
  modality: string;
  availability?: string;
  salary?: number;
  salaryType?: string;
  deadline?: string;
}