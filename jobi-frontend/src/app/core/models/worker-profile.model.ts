export interface WorkerProfile {

  id: number;

  userId: number;

  occupation: string;

  description: string | null;

  skills: string | null;

  experience: string | null;

  practicalExperience: string | null;

  location: string | null;

  availability: string | null;

  updatedAt: string;

}

export interface WorkerProfileRequest {

  occupation: string;

  description: string;

  skills: string;

  experience: string;

  practicalExperience: string;

  location: string;

  availability: string;

}