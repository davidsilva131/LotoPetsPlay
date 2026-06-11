'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LoginModal } from './login-modal';
import { RegisterModal } from './register-modal';
import { ForgotPasswordModal } from './forgot-password-modal';
import { CookieConsentWarning } from './cookie-consent-warning';
import type { LoginCredentials, RegisterData, PasswordResetRequest } from '@/src/domain/entities';
import {
  registerUserUseCase,
  loginUserUseCase,
  requestPasswordResetUseCase,
} from '@/src/infrastructure/di/container';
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
    const result = await loginUserUseCase.execute(credentials);

    if (result.error) {
      if (
        result.error.includes('Email not confirmed') ||
        result.error.includes('confirmar tu email')
      ) {
        showToast.emailNotConfirmed();
      } else if (
        result.error.includes('Credenciales inválidas') ||
        result.error.includes('Credenciales inválidas')
      ) {
        showToast.authError('Credenciales inválidas. Verifica tu email y contraseña.');
      } else {
        showToast.authError(result.error);
      }
      throw new Error(result.error);
    }

    if (result.user) {
      const { setUser } = useAuthStore.getState();
      setUser(result.user);
    }

    showToast.loginSuccess(result.user?.firstName || 'Usuario');
    setIsLoginModalOpen(false);

    setTimeout(() => {
      router.replace('/home');
    }, 100);

    return result;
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
        <nav className="flex gap-4 mb-6 items-center">
          <div className="text-white font-semibold">Hola, {user?.firstName || 'Usuario'}</div>
          <Button
            className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide cursor-pointer"
            onClick={handleLogout}
          >
            CERRAR SESIÓN
          </Button>
        </nav>
      ) : (
        <nav className="flex gap-4 mb-6">
          <Button
            variant="outline"
            className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide min-w-60"
            onClick={() => handleAuthClick('login')}
          >
            INICIO DE SESIÓN
          </Button>
          <Button
            className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 min-w-60"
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
