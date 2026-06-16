'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, CheckCircle2, Send, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  requestPasswordResetSchema,
  type RequestPasswordResetInput,
} from '@/lib/validations/reset-password.schema';
import type { PasswordResetRequestDTO as PasswordResetRequest } from '@/application/dto/auth/password-reset.dto';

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

  const handleOpenChange = (open: boolean) => {
    if (!open) handleClose();
  };

  const onFormSubmit = async (data: RequestPasswordResetInput) => {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      setEmailSent(true);
      setTimeout(() => {
        handleClose();
      }, 5000);
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="overflow-hidden sm:max-w-[480px] border-0 bg-gradient-to-br from-[#1a1535] via-[#0f0a2e] to-[#1a0f2e] shadow-2xl shadow-violet-royal/40">
        <div className="absolute -top-24 -right-24 size-72 bg-violet-royal/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 size-72 bg-blue-ocean/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative">
          {!emailSent ? (
            <>
              <div className="flex justify-center mb-5">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-royal to-blue-ocean rounded-full blur-md opacity-70 animate-pulse" />
                  <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-violet-royal to-blue-ocean flex items-center justify-center shadow-lg shadow-violet-royal/50 ring-2 ring-white/10">
                    <KeyRound className="w-7 h-7 text-white" />
                  </div>
                </div>
              </div>

              <DialogHeader className="space-y-2 pb-4">
                <DialogTitle className="text-2xl font-bold text-center text-white tracking-tight">
                  ¿Olvidaste tu contraseña?
                </DialogTitle>
                <DialogDescription className="text-center text-base text-white/70">
                  Ingresa tu email y te enviaremos un enlace para restablecer tu contraseña
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={handleSubmit(onFormSubmit)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && e.target instanceof HTMLInputElement) {
                    e.preventDefault();
                    handleSubmit(onFormSubmit)();
                  }
                }}
                className="space-y-5 py-4"
              >
                <Input
                  id="email"
                  label="Correo Electrónico"
                  type="email"
                  placeholder="tu@email.com"
                  error={errors.email?.message}
                  disabled={isSubmitting}
                  autoComplete="email"
                  {...register('email')}
                />

                <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white hover:border-white/30 backdrop-blur-sm cursor-pointer"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto text-white font-semibold bg-gradient-to-r from-violet-royal to-blue-ocean hover:from-[#5a4fa8] hover:to-[#1f3fd4] border-0 shadow-lg shadow-violet-royal/40 hover:shadow-violet-royal/60 transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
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
                        Enviando...
                      </span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Enviar enlace
                      </>
                    )}
                  </Button>
                </div>
              </form>

              <div className="text-center pt-6 mt-6 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenLogin();
                  }}
                  className="text-sm text-blue-400 hover:text-white hover:underline font-medium transition-colors cursor-pointer"
                >
                  Volver al inicio de sesión
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-2">
              <div className="flex justify-center mb-5">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/40 to-emerald-500/40 rounded-full blur-md opacity-70 animate-pulse" />
                  <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/50 ring-2 ring-white/10">
                    <CheckCircle2 className="w-10 h-10 text-white" />
                  </div>
                </div>
              </div>

              <DialogHeader className="space-y-2 pb-4">
                <DialogTitle className="text-2xl font-bold text-center text-white tracking-tight">
                  ¡Email enviado!
                </DialogTitle>
                <DialogDescription className="text-center text-base text-white/70">
                  Revisa tu bandeja de entrada. Te hemos enviado un enlace para restablecer tu
                  contraseña.
                </DialogDescription>
              </DialogHeader>

              <div className="bg-blue-500/10 border border-blue-400/30 rounded-lg p-4 mb-6 backdrop-blur-sm">
                <p className="text-sm text-blue-200">
                  <strong className="text-white">Consejo:</strong> Si no encuentras el email, revisa
                  tu carpeta de spam o correo no deseado.
                </p>
              </div>

              <Button
                onClick={handleClose}
                className="w-full sm:w-auto text-white font-semibold bg-gradient-to-r from-violet-royal to-blue-ocean hover:from-[#5a4fa8] hover:to-[#1f3fd4] border-0 shadow-lg shadow-violet-royal/40 hover:shadow-violet-royal/60 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                Entendido
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
