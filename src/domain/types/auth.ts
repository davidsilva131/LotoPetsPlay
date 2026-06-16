export interface LoginCredentials {
  emailOrUsername: string;
  password: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  documentType: string;
  documentNumber: string;
  password: string;
  isAdult: boolean;
}

export interface UserProfile {
  balance: number;
  balance_ves: number;
  avatar_url: string | null;
  username: string | null;
}
