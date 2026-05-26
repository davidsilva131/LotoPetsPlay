'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LoginModal } from './login-modal';
import { RegisterModal } from './register-modal';
import { ForgotPasswordModal } from './forgot-password-modal';
import type { LoginCredentials, RegisterData, PasswordResetRequest } from '@/src/domain/entities';
import {
  registerUserUseCase,
  loginUserUseCase,
  requestPasswordResetUseCase,
} from '@/src/infrastructure/di/container';
import { showToast } from '@/lib/utils/toast';
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase } from '@/src/infrastructure/config/supabase';

export function AuthButtons() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();

  const handleLogin = async (credentials: LoginCredentials) => {
    const result = await loginUserUseCase.execute(credentials);

    if (result.error) {
      // Mostrar toast especÃ­fico segÃºn el error
      if (
        result.error.includes('Email not confirmed') ||
        result.error.includes('confirmar tu email')
      ) {
        showToast.emailNotConfirmed();
      } else if (
        result.error.includes('Invalid login credentials') ||
        result.error.includes('Credenciales invÃ¡lidas')
      ) {
        showToast.authError('Credenciales invÃ¡lidas. Verifica tu email y contraseÃ±a.');
      } else {
        showToast.authError(result.error);
      }
      throw new Error(result.error);
    }

    // Guardar usuario en el store de Zustand PRIMERO
    if (result.user) {
      const { setUser } = useAuthStore.getState();
      setUser(result.user);

      // Crear perfil si no existe
      try {
        const {
          id,
          email,
          firstName,
          lastName,
          phoneNumber,
          documentType,
          documentNumber,
          username,
          avatar_url,
        } = result.user;
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', id)
          .single();

        if (!existingProfile) {
          await supabase.from('profiles').insert([
            {
              id,
              email,
              first_name: firstName || '',
              last_name: lastName || '',
              phone_number: phoneNumber || '',
              document_type: documentType || '',
              document_number: documentNumber || '',
              username: username || '',
              avatar_url: avatar_url || '',
              is_online: true,
              balance: 0,
            },
          ]);
        }
      } catch {}
    }

    showToast.loginSuccess(result.user?.firstName || 'Usuario');

    // Cerrar el modal
    setIsLoginModalOpen(false);

    // PequeÃ±o delay para asegurar que el DOM se actualice
    setTimeout(() => {
      router.replace('/home');
    }, 100);

    return result;
  };

  const handleRegister = async (data: RegisterData) => {
    try {
      const result = await registerUserUseCase.execute(data);

      // El modal es el encargado de mostrar errores por campo/toasts.
      return result;
    } catch (error) {
      throw error;
    }
  };

  const handleLogout = () => {
    logout();
    showToast.success('SesiÃ³n cerrada', 'Has cerrado sesiÃ³n correctamente');
    window.location.href = '/';
  };

  const handleForgotPassword = async (data: PasswordResetRequest) => {
    const result = await requestPasswordResetUseCase.execute(data);

    if (result.error) {
      showToast.authError(result.error);
      throw new Error(result.error);
    }

    showToast.success(
      'Email enviado',
      'Revisa tu bandeja de entrada para restablecer tu contraseÃ±a',
    );
  };

  const openLoginModal = () => {
    setIsRegisterModalOpen(false);
    setIsForgotPasswordModalOpen(false);
    setIsLoginModalOpen(true);
  };

  const openRegisterModal = () => {
    setIsLoginModalOpen(false);
    setIsForgotPasswordModalOpen(false);
    setIsRegisterModalOpen(true);
  };

  const openForgotPasswordModal = () => {
    setIsLoginModalOpen(false);
    setIsRegisterModalOpen(false);
    setIsForgotPasswordModalOpen(true);
  };

  return (
    <>
      {isAuthenticated ? (
        <nav className="flex gap-4 mb-6 items-center">
          <div className="text-white font-semibold">Hola, {user?.firstName || 'Usuario'}</div>
          <Button
            className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide cursor-pointer"
            onClick={handleLogout}
          >
            CERRAR SESIÃ“N
          </Button>
        </nav>
      ) : (
        <nav className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Button
            variant="outline"
            className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide w-full sm:w-auto sm:min-w-48"
            onClick={() => setIsLoginModalOpen(true)}
          >
            INICIO DE SESIÃ“N
          </Button>
          <Button
            className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 w-full sm:w-auto sm:min-w-48"
            onClick={() => setIsRegisterModalOpen(true)}
          >
            REGÃSTRATE
          </Button>
        </nav>
      )}

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleLogin}
        onOpenRegister={openRegisterModal}
        onOpenForgotPassword={openForgotPasswordModal}
      />

      <RegisterModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegister={handleRegister}
        onOpenLogin={openLoginModal}
      />

      <ForgotPasswordModal
        isOpen={isForgotPasswordModalOpen}
        onClose={() => setIsForgotPasswordModalOpen(false)}
        onSubmit={handleForgotPassword}
        onOpenLogin={openLoginModal}
      />
    </>
  );
}
