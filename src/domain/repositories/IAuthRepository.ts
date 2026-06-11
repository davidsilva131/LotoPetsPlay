import { LoginCredentials } from '../entities/LoginCredentials';
import { RegisterData } from '../entities/RegisterData';
import { AuthSession } from '../entities/AuthSession';

export interface IAuthRepository {
  signInWithPassword(credentials: LoginCredentials): Promise<AuthSession>;
  signUp(data: RegisterData): Promise<AuthSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  refreshSession(refreshToken: string): Promise<AuthSession>;
  getCurrentSession(): Promise<AuthSession | null>;
}
