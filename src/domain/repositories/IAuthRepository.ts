import type { LoginCredentialsDTO } from '@/application/dto/auth/login-credentials.dto';
import type { RegisterDataDTO } from '@/application/dto/auth/register-data.dto';
import type { UserProfileDTO } from '@/application/dto/auth/user-profile.dto';
import { AuthSession } from '../entities/AuthSession';

export interface IAuthRepository {
  signInWithPassword(credentials: LoginCredentialsDTO): Promise<AuthSession>;
  signUp(data: RegisterDataDTO): Promise<AuthSession>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  refreshSession(refreshToken: string): Promise<AuthSession>;
  getCurrentSession(): Promise<AuthSession | null>;
  getProfile(userId: string): Promise<UserProfileDTO>;
}
