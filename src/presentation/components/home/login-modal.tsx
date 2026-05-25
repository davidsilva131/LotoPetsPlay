'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
    console.log('🔐 [LOGIN-MODAL] Iniciando onSubmit...');
    setIsLoading(true);
    setRateLimitError(null);

    try {
      // Verificar rate limiting (máximo 5 intentos cada 15 minutos)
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

      console.log('📞 [LOGIN-MODAL] Llamando a onLogin...');
      // Solo ejecutar onLogin, toda la lógica está en auth-buttons
      await onLogin?.(credentials);

      console.log('✅ [LOGIN-MODAL] onLogin completado');

      // Si el login es exitoso, resetear el rate limiter
      rateLimiter.reset(clientId + '_login');

      console.log('🔄 [LOGIN-MODAL] Cerrando modal y limpiando formulario...');
      reset();
      onClose();
      console.log('✅ [LOGIN-MODAL] Modal cerrado exitosamente');
    } catch (error) {
      console.error('💥 [LOGIN-MODAL] Error capturado:', error);
      // Re-lanzar el error para que auth-buttons lo maneje
      throw error;
    } finally {
      console.log('🏁 [LOGIN-MODAL] Finalizando onSubmit, setIsLoading(false)');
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
      <DialogContent className="sm:max-w-[480px] border-2" style={{ borderColor: '#483E8C' }}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader className="space-y-3 pb-4">
            <DialogTitle className="text-2xl font-bold text-center" style={{ color: '#483E8C' }}>
              Iniciar Sesión
            </DialogTitle>
            <DialogDescription className="text-center text-base">
              Ingresa tus credenciales para acceder a tu cuenta
            </DialogDescription>
            {rateLimitError && (
              <div className="bg-yellow-50 border-2 border-yellow-400 text-yellow-800 px-4 py-3 rounded-lg text-sm">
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

          <div className="space-y-5 py-4">
            <Input
              {...register('emailOrUsername')}
              label="Email o Usuario"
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
              className="w-full sm:w-auto border-2 hover:bg-gray-50"
              style={{ borderColor: '#483E8C', color: '#483E8C' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto text-white font-semibold transition-all duration-200 hover:scale-105 hover:shadow-lg"
              style={{
                backgroundColor: '#483E8C',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#1730C0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#483E8C';
              }}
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
                'Iniciar Sesión'
              )}
            </Button>
          </DialogFooter>

          {/* Forgot Password Link */}
          <div className="text-center pt-4">
            <button
              type="button"
              className="text-sm text-[#0052FF] hover:underline font-medium"
              disabled={isLoading}
              onClick={() => {
                onClose();
                onOpenForgotPassword?.();
              }}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <div className="text-center pt-6 mt-6 border-t">
            <p className="text-sm text-muted-foreground">
              ¿No tienes una cuenta?{' '}
              <button
                type="button"
                className="font-bold hover:underline transition-colors duration-200"
                style={{ color: '#483E8C' }}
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
      </DialogContent>
    </Dialog>
  );
}
