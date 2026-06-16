'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LoginModal } from './login-modal';
import { RegisterModal } from './register-modal';
import { ForgotPasswordModal } from './forgot-password-modal';
import { CookieConsentWarning } from './cookie-consent-warning';
import type { LoginCredentials, RegisterData } from '@/domain/types/auth';
import type { PasswordResetRequestDTO as PasswordResetRequest } from '@/application/dto/auth/password-reset.dto';
import {
  registerUserUseCase,
  loginUserUseCase,
  requestPasswordResetUseCase,
} from '@/infrastructure/di/container';
import { showToast } from '@/lib/utils/toast';
import { useAuthStore } from '@/lib/store/auth-store';
import { useCookieConsentStore } from '@/lib/store/cookie-consent-store';

type PendingAuthAction = 'login' | 'register' | 'forgot' | null;

export function AuthButtons() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false);
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const [pendingAuthAction, setPendingAuthAction] = useState<PendingAuthAction>(null);
  const { user, isAuthenticated, logout } = useAuthStore();
  const consent = useCookieConsentStore((state) => state.consent);
  const setConsent = useCookieConsentStore((state) => state.setConsent);
  const router = useRouter();

  const handleAuthClick = (action: Exclude<PendingAuthAction, null>) => {
    if (consent !== 'accepted') {
      setPendingAuthAction(action);
      setIsWarningOpen(true);
      return;
    }
    if (action === 'login') {
      setIsRegisterModalOpen(false);
      setIsForgotPasswordModalOpen(false);
      setIsLoginModalOpen(true);
    } else if (action === 'register') {
      setIsLoginModalOpen(false);
      setIsForgotPasswordModalOpen(false);
      setIsRegisterModalOpen(true);
    } else {
      setIsLoginModalOpen(false);
      setIsRegisterModalOpen(false);
      setIsForgotPasswordModalOpen(true);
    }
  };

  const handleWarningAccept = () => {
    setConsent('accepted');
    setIsWarningOpen(false);
    if (pendingAuthAction) {
      handleAuthClick(pendingAuthAction);
      setPendingAuthAction(null);
    }
  };

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      const session = await loginUserUseCase.execute(credentials);

      // Profile enrichment is handled by useAuthSession hook
      showToast.loginSuccess(session.userMetadata?.first_name || 'Usuario');
      setIsLoginModalOpen(false);

      setTimeout(() => {
        router.replace('/home');
      }, 100);

      return session;
    } catch (error) {
      const authError = error as { type?: string; message?: string };
      const message =
        error instanceof Error ? error.message : (authError.message ?? 'Error al iniciar sesión');

      if (authError.type === 'EMAIL_NOT_CONFIRMED') {
        showToast.emailNotConfirmed();
      } else if (authError.type === 'INVALID_CREDENTIALS') {
        showToast.authError('Credenciales inválidas. Verifica tu email y contraseña.');
      } else {
        showToast.authError(message);
      }

      throw error;
    }
  };

  const handleRegister = async (data: RegisterData) => {
    try {
      const result = await registerUserUseCase.execute(data);
      return result;
    } catch (error) {
      throw error;
    }
  };

  const handleLogout = () => {
    logout();
    showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente');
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
      'Revisa tu bandeja de entrada para restablecer tu contraseña',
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
        <nav className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6 items-center">
          <div className="text-white font-semibold">Hola, {user?.firstName || 'Usuario'}</div>
          <Button
            className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide w-full sm:w-auto cursor-pointer"
            onClick={handleLogout}
          >
            CERRAR SESIÓN
          </Button>
        </nav>
      ) : (
        <nav className="flex flex-col xs:flex-row gap-3 xs:gap-4 mb-6 w-full">
          <Button
            className="w-full xs:w-auto xs:min-w-60 text-white font-semibold bg-gradient-to-r from-violet-royal to-blue-ocean hover:from-[#5a4fa8] hover:to-[#1f3fd4] border-0 shadow-lg shadow-violet-royal/40 hover:shadow-violet-royal/60 transition-all cursor-pointer"
            onClick={() => handleAuthClick('login')}
          >
            INICIO DE SESIÓN
          </Button>
          <Button
            className="w-full xs:w-auto xs:min-w-60 bg-[#F7DA10] hover:bg-yellow-600 text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide cursor-pointer"
            onClick={() => handleAuthClick('register')}
          >
            REGISTRATE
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

      <CookieConsentWarning
        isOpen={isWarningOpen}
        onClose={() => {
          setIsWarningOpen(false);
          setPendingAuthAction(null);
        }}
        onAccept={handleWarningAccept}
        onReject={() => {
          setConsent('rejected');
          setIsWarningOpen(false);
          setPendingAuthAction(null);
        }}
      />
    </>
  );
}
