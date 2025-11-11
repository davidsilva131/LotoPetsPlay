import { RegisterData } from '../entities/RegisterData';
import { User } from '../entities/User';

export interface AuthResponse {
  user: User | null;
  error: string | null;
}

export interface IAuthRepository {
  register(data: RegisterData): Promise<AuthResponse>;
  login(email: string, password: string): Promise<AuthResponse>;
  logout(): Promise<{ error: string | null }>;
  getCurrentUser(): Promise<User | null>;
}
