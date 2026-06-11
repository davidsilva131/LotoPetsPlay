export interface User {
  id: string;
  username?: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  documentType: string;
  documentNumber: string;
  createdAt: Date;
  isOnline?: boolean;
  balance?: number;
  balance_ves?: number;
  profileImage?: string;
  avatar_url?: string;
}
