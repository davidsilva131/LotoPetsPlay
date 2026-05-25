'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  requestPasswordResetSchema,
  type RequestPasswordResetInput,
} from '@/lib/validations/reset-password.schema';
import type { PasswordResetRequest } from '@/src/domain/entities';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PasswordResetRequest) => Promise<void>;
  onOpenLogin: () => void;
}

export function ForgotPasswordModal({
  isOpen,
  onClose,
  onSubmit,
  onOpenLogin,
}: ForgotPasswordModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RequestPasswordResetInput>({
    resolver: zodResolver(requestPasswordResetSchema),
  });

  const handleClose = () => {
    reset();
    setEmailSent(false);
    onClose();
  };

  const onFormSubmit = async (data: RequestPasswordResetInput) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      setEmailSent(true);
      // Auto-cerrar después de 5 segundos
      setTimeout(() => {
        handleClose();
      }, 5000);
    } catch (error) {
      console.error('Error al solicitar reset:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="bg-white rounded-2xl p-8 w-full max-w-md">
        {!emailSent ? (
          <>
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-[#483E8C] to-[#0052FF] rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔐</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">¿Olvidaste tu contraseña?</h2>
              <p className="text-gray-600 text-sm">
                Ingresa tu email y te enviaremos un enlace para restablecer tu contraseña
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-gray-700 font-medium">
                  Correo Electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tu@email.com"
                  className={`mt-1 ${errors.email ? 'border-red-500' : ''}`}
                  {...register('email')}
                  disabled={isSubmitting}
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#483E8C] via-[#1730C0] to-[#0052FF] hover:opacity-90 text-white font-bold py-3 rounded-lg transition-all"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Enviando...
                  </span>
                ) : (
                  'Enviar enlace de recuperación'
                )}
              </Button>
            </form>

            {/* Footer */}
            <div className="mt-6 text-center">
              <button
                onClick={onOpenLogin}
                className="text-[#0052FF] hover:underline font-medium text-sm"
              >
                ← Volver al inicio de sesión
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Success State */}
            <div className="text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-4xl">✅</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-3">¡Email enviado!</h2>
              <p className="text-gray-600 mb-6">
                Revisa tu bandeja de entrada. Te hemos enviado un enlace para restablecer tu
                contraseña.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800">
                  <strong>💡 Consejo:</strong> Si no encuentras el email, revisa tu carpeta de spam
                  o correo no deseado.
                </p>
              </div>
              <Button
                onClick={handleClose}
                className="w-full bg-gradient-to-r from-[#483E8C] via-[#1730C0] to-[#0052FF] hover:opacity-90 text-white font-bold py-3 rounded-lg"
              >
                Entendido
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
