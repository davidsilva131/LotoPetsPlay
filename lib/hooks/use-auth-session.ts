'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase } from '@/src/infrastructure/config/supabase';

/**
 * Hook para sincronizar la sesión de Supabase con el store de Zustand
 */
export function useAuthSession() {
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const setLoading = useAuthStore((state) => state.setLoading);

  useEffect(() => {
    // Verificar sesión actual
    const checkSession = async () => {
      try {
        console.log('🔍 [AUTH-SESSION] Verificando sesión...')
        setLoading(true);
        const { data: { session } } = await supabase.auth.getSession();
        
        console.log('📦 [AUTH-SESSION] Sesión de Supabase:', session ? 'Existe' : 'No existe')
        
        if (session?.user) {
          console.log('✅ [AUTH-SESSION] Usuario autenticado en Supabase:', session.user.email)
          // Obtener información adicional del perfil si existe
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile) {
            console.log('✅ [AUTH-SESSION] Perfil encontrado, guardando en store')
            setUser({
              id: profile.id,
              email: profile.email,
              firstName: profile.first_name,
              lastName: profile.last_name,
              phoneNumber: profile.phone_number,
              documentType: profile.document_type,
              documentNumber: profile.document_number,
              createdAt: new Date(profile.created_at),
            });
          } else {
            // Si no hay perfil pero hay sesión, usar datos básicos del user
            console.log('⚠️ [AUTH-SESSION] Sin perfil, usando metadata')
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              firstName: session.user.user_metadata?.first_name || '',
              lastName: session.user.user_metadata?.last_name || '',
              phoneNumber: session.user.user_metadata?.phone_number || '',
              documentType: session.user.user_metadata?.document_type || 'CC',
              documentNumber: session.user.user_metadata?.document_number || '',
              createdAt: new Date(session.user.created_at),
            });
          }
        } else {
          console.log('⚠️ [AUTH-SESSION] Sin sesión en Supabase')
          // No hacer logout automáticamente, dejar que las páginas decidan
          setLoading(false);
          return;
        }
      } catch (error) {
        console.error('❌ [AUTH-SESSION] Error al verificar sesión:', error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    // Escuchar cambios en la autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔐 Auth state changed:', event);
      
      if (event === 'SIGNED_IN' && session?.user) {
        // Usuario inició sesión
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setUser({
            id: profile.id,
            email: profile.email,
            firstName: profile.first_name,
            lastName: profile.last_name,
            phoneNumber: profile.phone_number,
            documentType: profile.document_type,
            documentNumber: profile.document_number,
            createdAt: new Date(profile.created_at),
          });
        }
      } else if (event === 'SIGNED_OUT') {
        // Usuario cerró sesión
        logout();
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('🔄 Token refreshed');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []); // Sin dependencias para evitar loops
}
