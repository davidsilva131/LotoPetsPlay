import type { DocumentType } from '@/domain/entities/RegisterData';

export interface RegisterDataDTO {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  documentType: DocumentType;
  documentNumber: string;
  password: string;
  confirmPassword: string;
  isAdult: boolean;
}
