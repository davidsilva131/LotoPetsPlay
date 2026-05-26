'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Session } from '@supabase/supabase-js';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from '@/lib/validations/reset-password.schema';
import { resetPasswordUseCase } from '@/src/infrastructure/di/container';
import { showToast } from '@/lib/utils/toast';
import { supabase } from '@/src/infrastructure/config/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isValidToken, setIsValidToken] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  // Verificar que existe el token en la URL y la sesiÃ³n
  useEffect(() => {
    const checkRecoverySession = async () => {
      try {
        // Escuchar especÃ­ficamente el evento PASSWORD_RECOVERY de Supabase
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event: string, session: Session | null) => {
          if (event === 'PASSWORD_RECOVERY') {
            if (session) {
              setIsValidToken(true);
            }
          }
        });

        // Esperar un poco para que Supabase procese el token del hash
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // Verificar si ya tenemos una sesiÃ³n vÃ¡lida (el token se procesÃ³)
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          showToast.error('Error al verificar sesiÃ³n. Solicita un nuevo enlace.');
          setTimeout(() => {
            router.push('/');
          }, 3000);
          subscription.unsubscribe();
          return;
        }

        // Si ya se detectÃ³ el token vÃ¡lido, no continuar
        if (isValidToken) {
          subscription.unsubscribe();
          return;
        }

        if (!session) {
          showToast.error('Link invÃ¡lido o expirado. Solicita un nuevo enlace de recuperaciÃ³n.');
          setTimeout(() => {
            router.push('/');
          }, 3000);
          subscription.unsubscribe();
          return;
        }

        // Si hay sesiÃ³n pero no vino del evento PASSWORD_RECOVERY,
        // verificar que el hash contenga tokens de recuperaciÃ³n
        const hash = window.location.hash;
        if (hash && (hash.includes('type=recovery') || hash.includes('access_token'))) {
          setIsValidToken(true);
        } else if (session) {
          // Hay sesiÃ³n pero puede que sea de recovery

          setIsValidToken(true);
        }

        subscription.unsubscribe();
      } catch {
        showToast.error('Error al verificar sesiÃ³n');
        setTimeout(() => {
          router.push('/');
        }, 3000);
      }
    };

    checkRecoverySession();
  }, [router, isValidToken]);

  const onSubmit = async (data: ResetPasswordInput) => {
    setIsSubmitting(true);

    try {
      const result = await resetPasswordUseCase.execute(data);

      if (result.error) {
        showToast.authError(result.error);
        return;
      }

      // Cerrar sesiÃ³n para forzar nuevo login con la nueva contraseÃ±a
      await supabase.auth.signOut();

      showToast.success(
        'ContraseÃ±a actualizada',
        'Tu contraseÃ±a ha sido restablecida correctamente. Inicia sesiÃ³n con tu nueva contraseÃ±a.',
      );

      // Redirigir al login despuÃ©s de 2 segundos
      setTimeout(() => {
        router.push('/');
      }, 2000);
    } catch {
      showToast.error('OcurriÃ³ un error inesperado');
    } finally {
      setIsSubmitting(false);
    }
  };

  const password = watch('password');

  // ValidaciÃ³n de requisitos de contraseÃ±a
  const passwordRequirements = [
    { label: 'MÃ­nimo 8 caracteres', met: password?.length >= 8 },
    { label: 'Una mayÃºscula', met: /[A-Z]/.test(password || '') },
    { label: 'Una minÃºscula', met: /[a-z]/.test(password || '') },
    { label: 'Un nÃºmero', met: /[0-9]/.test(password || '') },
    { label: 'Un carÃ¡cter especial', met: /[^A-Za-z0-9]/.test(password || '') },
  ];

  // Mostrar loading mientras verifica el token
  if (!isValidToken) {
    return (
      <main className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/backgrounds/Back-1.jpg"
            alt="Background"
            fill
            className="object-cover"
            priority
            quality={100}
          />
        </div>
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#483E8C] to-[#0052FF] rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Verificando enlace...</h2>
          <p className="text-gray-600 text-sm">Por favor espera un momento</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      {/* Fondo */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="/backgrounds/Back-1.jpg"
          alt="Background"
          fill
          className="object-cover"
          priority
          quality={100}
        />
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[#483E8C] to-[#0052FF] rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">ðŸ”‘</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Restablecer ContraseÃ±a</h1>
          <p className="text-gray-600">Crea una nueva contraseÃ±a segura para tu cuenta</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Nueva contraseÃ±a */}
          <div>
            <Label htmlFor="password" className="text-gray-700 font-medium">
              Nueva ContraseÃ±a
            </Label>
            <div className="relative mt-1">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Ingresa tu nueva contraseÃ±a"
                className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
                {...register('password')}
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? 'ðŸ‘ï¸' : 'ðŸ‘ï¸â€ðŸ—¨ï¸'}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
            )}
          </div>

          {/* Requisitos de contraseÃ±a */}
          {password && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Requisitos de contraseÃ±a:</p>
              <ul className="space-y-1">
                {passwordRequirements.map((req, index) => (
                  <li
                    key={index}
                    className={`text-sm flex items-center gap-2 ${
                      req.met ? 'text-green-600' : 'text-gray-500'
                    }`}
                  >
                    <span>{req.met ? 'âœ…' : 'â­•'}</span>
                    {req.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Confirmar contraseÃ±a */}
          <div>
            <Label htmlFor="confirmPassword" className="text-gray-700 font-medium">
              Confirmar ContraseÃ±a
            </Label>
            <div className="relative mt-1">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirma tu nueva contraseÃ±a"
                className={`pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                {...register('confirmPassword')}
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showConfirmPassword ? 'ðŸ‘ï¸' : 'ðŸ‘ï¸â€ðŸ—¨ï¸'}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-red-500 text-sm mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-[#483E8C] via-[#1730C0] to-[#0052FF] hover:opacity-90 text-white font-bold py-3 rounded-lg transition-all"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Actualizando...
              </span>
            ) : (
              'Restablecer ContraseÃ±a'
            )}
          </Button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center">
          <button
            onClick={() => router.push('/')}
            className="text-sm text-gray-600 hover:text-gray-800 hover:underline"
            disabled={isSubmitting}
          >
            â† Volver al inicio
          </button>
        </div>
      </div>
    </main>
  );
}
