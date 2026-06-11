import { AuthSession } from '../entities/AuthSession';

export interface IAuthSessionRepository {
  getCurrentSession(): Promise<AuthSession | null>;
  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void): () => void;
  refreshToken(): Promise<string | null>;
  signOut(): Promise<void>;
}
