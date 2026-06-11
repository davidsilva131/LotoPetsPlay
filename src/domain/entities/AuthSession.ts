export interface AuthSessionUserMetadata {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  document_type?: string;
  document_number?: string;
  [key: string]: unknown;
}

export interface AuthSession {
  userId: string;
  email: string;
  accessToken: string;
  expiresAt: number | null;
  createdAt: string;
  userMetadata: AuthSessionUserMetadata;
}
