import type { LoginCredentials, RegisterData, UserProfile } from '../types/auth';
import { AuthSession } from '../entities/AuthSession';

export interface IAuthRepository {
  signInWithPassword(credentials: LoginCredentials): Promise<AuthSession>;
  signUp(data: RegisterData): Promise<AuthSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  refreshSession(refreshToken: string): Promise<AuthSession>;
  getCurrentSession(): Promise<AuthSession | null>;
  getProfile(userId: string): Promise<UserProfile>;
}
