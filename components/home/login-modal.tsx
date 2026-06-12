'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { loginSchema, type LoginFormData } from '@/lib/validations/login.schema';
import type { LoginCredentials } from '@/src/domain/entities';
import { AuthError } from '@/src/domain/errors/AuthError';
import { rateLimiter, getClientIdentifier } from '@/lib/utils/rate-limiter';
import { showToast } from '@/lib/utils/toast';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin?: (credentials: LoginCredentials) => void | Promise<void> | Promise<unknown>;
  onOpenRegister?: () => void;
  onOpenForgotPassword?: () => void;
}

export function LoginModal({
  isOpen,
  onClose,
  onLogin,
  onOpenRegister,
  onOpenForgotPassword,
}: LoginModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setRateLimitError(null);

    try {
      const clientId = getClientIdentifier();
      const canProceed = rateLimiter.check(clientId + '_login', 5, 15 * 60 * 1000);

      if (!canProceed) {
        const resetTime = rateLimiter.getResetTime(clientId + '_login');
        const minutes = Math.ceil(resetTime / 60);
        const errorMsg = `Has excedido el límite de intentos de inicio de sesión. Intenta nuevamente en ${minutes} minuto${minutes !== 1 ? 's' : ''}.`;
        setRateLimitError(errorMsg);
        showToast.warning('Límite de intentos excedido', errorMsg);
        setIsLoading(false);
        return;
      }

      const credentials: LoginCredentials = {
        emailOrUsername: data.emailOrUsername,
        password: data.password,
      };

      await onLogin?.(credentials);

      rateLimiter.reset(clientId + '_login');

      reset();
      onClose();
    } catch (error) {
      if (error instanceof AuthError) {
        showToast.error('Error de inicio de sesión', error.message);
      } else {
        showToast.error('Error inesperado', 'Intenta de nuevo.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isLoading) {
      reset();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="overflow-hidden sm:max-w-[480px] border-0 bg-gradient-to-br from-[#1a1535] via-[#0f0a2e] to-[#1a0f2e] shadow-2xl shadow-violet-royal/40">
        <div className="absolute -top-24 -right-24 size-72 bg-violet-royal/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 size-72 bg-blue-ocean/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="flex justify-center mb-5">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-violet-royal to-blue-ocean rounded-full blur-md opacity-70 animate-pulse" />
            </div>
          </div>

          <DialogHeader className="space-y-2 pb-4">
            <DialogTitle className="text-2xl font-bold text-center text-white tracking-tight">
              Iniciar Sesión
            </DialogTitle>
            <DialogDescription className="text-center text-base text-white/70">
              Ingresa tus credenciales para acceder a tu cuenta
            </DialogDescription>
            {rateLimitError && (
              <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded-lg text-sm backdrop-blur-sm mt-2">
                <p className="font-semibold flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {rateLimitError}
                </p>
              </div>
            )}
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && e.target instanceof HTMLInputElement) {
                e.preventDefault();
                handleSubmit(onSubmit)();
              }
            }}
          >
            <div className="space-y-5 py-4">
              <Input
                {...register('emailOrUsername')}
                label="Email"
                type="text"
                placeholder="usuario@ejemplo.com o tu_usuario"
                error={errors.emailOrUsername?.message}
                disabled={isLoading}
                autoComplete="username"
              />

              <PasswordInput
                {...register('password')}
                label="Contraseña"
                placeholder="••••••••"
                error={errors.password?.message}
                disabled={isLoading}
                autoComplete="current-password"
              />
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isLoading}
                className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white hover:border-white/30 backdrop-blur-sm cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto text-white font-semibold bg-gradient-to-r from-violet-royal to-blue-ocean hover:from-[#5a4fa8] hover:to-[#1f3fd4] border-0 shadow-lg shadow-violet-royal/40 hover:shadow-violet-royal/60 transition-all cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Iniciando...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Iniciar Sesión
                  </>
                )}
              </Button>
            </DialogFooter>

            <div className="text-center pt-4">
              <button
                type="button"
                className="text-sm text-blue-400 hover:text-white hover:underline font-medium transition-colors cursor-pointer"
                disabled={isLoading}
                onClick={() => {
                  onClose();
                  onOpenForgotPassword?.();
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <div className="text-center pt-6 mt-6 border-t border-white/10">
              <p className="text-sm text-white/60">
                ¿No tienes una cuenta?{' '}
                <button
                  type="button"
                  className="font-bold hover:underline transition-colors text-white hover:text-violet-300 cursor-pointer"
                  disabled={isLoading}
                  onClick={() => {
                    onClose();
                    onOpenRegister?.();
                  }}
                >
                  Regístrate aquí
                </button>
              </p>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
