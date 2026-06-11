import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import type { IAuthSessionRepository } from '../../domain/repositories/IAuthSessionRepository';
import type { AuthSession, AuthSessionUserMetadata } from '../../domain/entities/AuthSession';

function toAuthSession(session: Session | null): AuthSession | null {
  if (!session?.user || !session.access_token) return null;
  const user: User = session.user;
  return {
    userId: user.id,
    email: user.email || '',
    accessToken: session.access_token,
    expiresAt: session.expires_at ?? null,
    createdAt: user.created_at,
    userMetadata: (user.user_metadata ?? {}) as AuthSessionUserMetadata,
  };
}

export class AuthSessionRepository implements IAuthSessionRepository {
  async getCurrentSession(): Promise<AuthSession | null> {
    const { data } = await supabase.auth.getSession();
    return toAuthSession(data.session);
  }

  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, toAuthSession(session));
    });
    return () => data.subscription.unsubscribe();
  }

  async refreshToken(): Promise<string | null> {
    const { data } = await supabase.auth.refreshSession();
    return data.session?.access_token ?? null;
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }
}
