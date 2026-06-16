'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, Sparkles, Shield } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { registerSchema, type RegisterFormData } from '@/lib/validations/register.schema';
import { DocumentType } from '@/domain/entities/DocumentType';
import type { RegisterData } from '@/domain/types/auth';
import type { RegisterUserResult } from '@/application/use-cases/RegisterUserUseCase';
import { rateLimiter, getClientIdentifier } from '@/lib/utils/rate-limiter';
import { showToast } from '@/lib/utils/toast';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegister?: (data: RegisterData) => Promise<RegisterUserResult>;
  onOpenLogin?: () => void;
}

const documentTypeLabels: Record<DocumentType, string> = {
  [DocumentType.CC]: 'Cédula de Ciudadanía',
  [DocumentType.TI]: 'Tarjeta de Identidad',
  [DocumentType.CE]: 'Cédula de Extranjería',
  [DocumentType.PP]: 'Pasaporte',
};

export function RegisterModal({ isOpen, onClose, onRegister, onOpenLogin }: RegisterModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    watch,
    setError,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      documentType: DocumentType.CC,
      isAdult: false,
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const password = watch('password');

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true);
      setRateLimitError(null);

      const clientId = getClientIdentifier();
      const canProceed = rateLimiter.check(clientId, 3, 15 * 60 * 1000);

      if (!canProceed) {
        const resetTime = rateLimiter.getResetTime(clientId);
        const minutes = Math.ceil(resetTime / 60);
        const errorMsg = `Has excedido el límite de intentos de registro. Intenta nuevamente en ${minutes} minuto${minutes !== 1 ? 's' : ''}.`;
        setRateLimitError(errorMsg);
        showToast.warning('Límite de intentos excedido', errorMsg);
        setIsLoading(false);
        return;
      }

      const registerData: RegisterData = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phoneNumber: data.phoneNumber,
        documentType: data.documentType,
        documentNumber: data.documentNumber,
        password: data.password,
        isAdult: data.isAdult,
      };

      if (!onRegister) {
        showToast.error('Registro no disponible', 'Intenta nuevamente en unos minutos');
        return;
      }

      const result = await onRegister(registerData);

      if (result?.errorType === 'EMAIL_ALREADY_EXISTS') {
        const msg = 'El correo electrónico ya está registrado.';
        setError('email', { type: 'manual', message: msg });
        showToast.error(msg);
        return;
      }

      if (result?.errorType === 'DOCUMENT_NUMBER_ALREADY_EXISTS') {
        const msg = 'El número de documento ya está registrado.';
        setError('documentNumber', { type: 'manual', message: msg });
        showToast.error(msg);
        return;
      }

      if (result?.error) {
        showToast.authError(result.error);
        return;
      }

      showToast.registerSuccess(data.firstName);
      rateLimiter.reset(clientId);
      reset();
      onClose();
    } catch {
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

  const handleOpenLoginModal = () => {
    onClose();
    onOpenLogin?.();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="scrollbar-styled overflow-hidden sm:max-w-[600px] max-h-[80vh] overflow-y-auto border-0 bg-gradient-to-br from-[#1a1535] via-[#0f0a2e] to-[#1a0f2e] shadow-2xl shadow-violet-royal/40">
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
              Crear Cuenta
            </DialogTitle>
            <DialogDescription className="text-center text-base text-white/70">
              Completa tus datos para registrarte en Loto Pets Play
            </DialogDescription>
            {rateLimitError && (
              <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded-lg text-sm backdrop-blur-sm mt-2">
                <p className="font-semibold flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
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
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  {...register('firstName')}
                  label="Nombres"
                  type="text"
                  placeholder="Juan Carlos"
                  error={errors.firstName?.message}
                  disabled={isLoading}
                  autoComplete="given-name"
                />

                <Input
                  {...register('lastName')}
                  label="Apellidos"
                  type="text"
                  placeholder="Pérez García"
                  error={errors.lastName?.message}
                  disabled={isLoading}
                  autoComplete="family-name"
                />
              </div>

              <Input
                {...register('email')}
                label="Correo Electrónico"
                type="email"
                placeholder="usuario@ejemplo.com"
                error={errors.email?.message}
                disabled={isLoading}
                autoComplete="email"
              />

              <Input
                {...register('phoneNumber')}
                label="Número de Teléfono"
                type="tel"
                placeholder="+57 300 123 4567"
                error={errors.phoneNumber?.message}
                disabled={isLoading}
                autoComplete="tel"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white block">Tipo de Documento</label>
                  <Controller
                    name="documentType"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isLoading}
                      >
                        <SelectTrigger
                          className={
                            errors.documentType
                              ? 'border-red-500/60 focus:ring-red-500/20'
                              : 'border-white/20 bg-white/5 text-white hover:border-white/30 focus:border-violet-royal focus:ring-violet-royal/20'
                          }
                        >
                          <SelectValue placeholder="Selecciona" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.values(DocumentType).map((type) => (
                            <SelectItem key={type} value={type}>
                              {documentTypeLabels[type]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.documentType && (
                    <p className="text-xs font-medium text-red-400 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {errors.documentType.message}
                    </p>
                  )}
                </div>

                <Input
                  {...register('documentNumber')}
                  label="Número de Documento"
                  type="text"
                  placeholder="1234567890"
                  error={errors.documentNumber?.message}
                  disabled={isLoading}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PasswordInput
                  label="Contraseña"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  disabled={isLoading}
                  error={errors.password?.message}
                  helperText={
                    !errors.password && !password
                      ? 'Mínimo 8 caracteres, 1 mayúscula, 1 minúscula y 1 número'
                      : undefined
                  }
                  {...register('password')}
                />

                <PasswordInput
                  label="Confirmar Contraseña"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  disabled={isLoading}
                  error={errors.confirmPassword?.message}
                  {...register('confirmPassword')}
                />
              </div>

              <div className="flex items-start gap-3 pt-2">
                <Controller
                  name="isAdult"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      id="isAdult"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                      className="mt-1"
                    />
                  )}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="isAdult"
                    className="text-sm font-medium leading-none text-white peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Soy mayor de 18 años
                  </label>
                  <p className="text-xs text-white/60">
                    Al registrarte, confirmas que eres mayor de edad.
                  </p>
                  {errors.isAdult && (
                    <p className="text-xs font-medium text-red-400 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {errors.isAdult.message}
                    </p>
                  )}
                </div>
              </div>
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
                    Registrando...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Crear Cuenta
                  </>
                )}
              </Button>
            </DialogFooter>

            <div className="text-center pt-6 mt-6 border-t border-white/10">
              <p className="text-sm text-white/60">
                ¿Ya tienes una cuenta?{' '}
                <button
                  type="button"
                  className="font-bold hover:underline transition-colors text-white hover:text-violet-300 cursor-pointer"
                  disabled={isLoading}
                  onClick={handleOpenLoginModal}
                >
                  Inicia sesión aquí
                </button>
              </p>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
