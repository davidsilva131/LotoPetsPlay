'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Turnstile } from '@marsidev/react-turnstile';
import { Shield, Lock, AlertTriangle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  adminLoginSchema,
  adminTotpSchema,
  type AdminLoginFormData,
  type AdminTotpFormData,
} from '@/lib/validations/admin-login';
import { useAdminAuthStore } from '@/lib/store/admin-auth-store';
import { rateLimiter, getClientIdentifier } from '@/lib/utils/rate-limiter';
import { showToast } from '@/lib/utils/toast';
import { createClient } from '@/src/infrastructure/config/supabase';

const TURNSTILE_SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? '';

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'credentials' | 'totp' | 'enrollment'>('credentials');
  const [isLoading, setIsLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaExpired, setCaptchaExpired] = useState(false);
  const [enrollmentQR, setEnrollmentQR] = useState<string | null>(null);
  const [enrollmentSecret, setEnrollmentSecret] = useState<string | null>(null);
  const [enrollmentFactorId, setEnrollmentFactorId] = useState<string | null>(null);

  const {
    register: registerCredentials,
    handleSubmit: handleCredentialsSubmit,
    formState: { errors: credentialsErrors },
    reset: resetCredentials,
  } = useForm<AdminLoginFormData>({
    resolver: zodResolver(adminLoginSchema),
    mode: 'onBlur',
    defaultValues: { captchaToken: '' },
  });

  const {
    register: registerTotp,
    handleSubmit: handleTotpSubmit,
    formState: { errors: totpErrors },
    reset: resetTotp,
  } = useForm<AdminTotpFormData>({
    resolver: zodResolver(adminTotpSchema),
    mode: 'onBlur',
  });

  const setAuthenticated = useAdminAuthStore((state) => state.setAuthenticated);
  const setMfaChallenge = useAdminAuthStore((state) => state.setMfaChallenge);

  const handleCredentials = async (data: AdminLoginFormData) => {
    setIsLoading(true);

    try {
      const clientId = getClientIdentifier();
      const canProceed = rateLimiter.check(clientId + '_admin_login', 5, 15 * 60 * 1000);

      if (!canProceed) {
        const resetTime = rateLimiter.getResetTime(clientId + '_admin_login');
        const minutes = Math.ceil(resetTime / 60);
        showToast.warning(
          'Límite de intentos excedido',
          `Intenta nuevamente en ${minutes} minuto${minutes !== 1 ? 's' : ''}.`,
        );
        setIsLoading(false);
        return;
      }

      // Verify captcha server-side
      const captchaResponse = await fetch('/api/admin/captcha-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: captchaToken }),
      });

      const captchaResult = (await captchaResponse.json()) as {
        success: boolean;
        error?: string;
      };

      if (!captchaResult.success) {
        showToast.error('Verificación fallida', captchaResult.error || 'Captcha inválido');
        setCaptchaExpired(true);
        setIsLoading(false);
        return;
      }

      const supabase = createClient();

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (authError) {
        showToast.error('Error de inicio de sesión', authError.message);
        setIsLoading(false);
        return;
      }

      if (authData.session) {
        // Check if user has admin role
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', authData.session.user.id)
          .single();

        if (profileError || profile?.role !== 'admin') {
          await supabase.auth.signOut();
          showToast.error('Acceso denegado', 'No tienes permisos de administrador');
          setIsLoading(false);
          return;
        }

        // List enrolled MFA factors
        const { data: mfaData, error: mfaListError } = await supabase.auth.mfa.listFactors();

        if (mfaListError || !mfaData?.totp || mfaData.totp.length === 0) {
          // No MFA factors enrolled — redirect to enrollment
          setAuthenticated(authData.session.user.id, authData.session.user.email ?? '');
          await startEnrollment(data.email, data.password);
          setIsLoading(false);
          return;
        }

        // Has TOTP factors — challenge the first one
        const firstFactor = mfaData.totp[0];

        const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
          factorId: firstFactor.id,
        });

        if (challengeError) {
          showToast.error('Error de verificación 2FA', challengeError.message);
          setIsLoading(false);
          return;
        }

        // Store challenge info for step 2
        setMfaChallenge(challengeData.id, firstFactor.id);
        showToast.info('Se requiere verificación 2FA', 'Ingresa tu código de autenticador');
        setStep('totp');
      }
    } catch {
      showToast.error('Error inesperado', 'Intenta de nuevo más tarde');
    } finally {
      setIsLoading(false);
    }
  };

  const startEnrollment = async (email: string, password: string) => {
    try {
      const supabase = createClient();

      // Sign in to get session for enrollment
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (signInError || !signInData.session) {
        showToast.error('Error de autenticación', 'No se pudo iniciar sesión para configurar MFA');
        return;
      }

      // Enroll TOTP factor
      const { data: enrollData, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
      });

      if (enrollError) {
        showToast.error('Error de configuración MFA', enrollError.message);
        return;
      }

      setEnrollmentFactorId(enrollData.id);
      setEnrollmentQR(enrollData.totp.qr_code);
      setEnrollmentSecret(enrollData.totp.secret);
      setStep('enrollment');
    } catch {
      showToast.error('Error', 'No se pudo iniciar el proceso de configuración MFA');
    }
  };

  const handleVerifyEnrollment = async (data: AdminTotpFormData) => {
    if (!enrollmentFactorId) {
      showToast.error('Error', 'No hay factor de MFA configurado');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      // Challenge the factor
      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({
          factorId: enrollmentFactorId,
        });

      if (challengeError) {
        showToast.error('Error de verificación', challengeError.message);
        setIsLoading(false);
        return;
      }

      // Verify the code
      const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
        challengeId: challengeData.id,
        factorId: enrollmentFactorId,
        code: data.code,
      });

      if (verifyError) {
        showToast.error('Código incorrecto', verifyError.message);
        setIsLoading(false);
        return;
      }

      if (verifyData.user) {
        setAuthenticated(verifyData.user.id, verifyData.user.email ?? '');
        showToast.success('¡Bienvenido!', 'MFA configurado exitosamente');
        router.push('/admin');
      }
    } catch {
      showToast.error('Error inesperado', 'Intenta de nuevo');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTotpVerify = async (data: AdminTotpFormData) => {
    setIsLoading(true);

    try {
      const supabase = createClient();
      const challengeId = useAdminAuthStore.getState().mfaChallengeId;
      const factorId = useAdminAuthStore.getState().mfaFactorId;

      if (!challengeId || !factorId) {
        showToast.error('Error de sesión', 'Sesión de verificación expirada');
        setStep('credentials');
        setIsLoading(false);
        return;
      }

      const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
        challengeId,
        factorId,
        code: data.code,
      });

      if (verifyError) {
        showToast.error('Código incorrecto', verifyError.message);
        setIsLoading(false);
        return;
      }

      if (verifyData.user) {
        setAuthenticated(verifyData.user.id, verifyData.user.email ?? '');
        showToast.success('¡Bienvenido!', 'Has iniciado sesión como administrador');
        router.push('/admin');
      }
    } catch {
      showToast.error('Error inesperado', 'Intenta de nuevo');
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'totp') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
        <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-8">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-lg" />
              <div className="relative bg-blue-500/10 p-4 rounded-full">
                <Lock className="w-8 h-8 text-blue-400" />
              </div>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-center text-white mb-2">Verificación 2FA</h1>
          <p className="text-center text-slate-400 mb-8 text-sm">
            Ingresa el código de 6 dígitos de tu aplicación autenticadora
          </p>

          <form onSubmit={handleTotpSubmit(handleVerifyEnrollment)} className="space-y-6">
            <Input
              {...registerTotp('code')}
              label="Código TOTP"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              error={totpErrors.code?.message}
              disabled={isLoading}
              autoComplete="one-time-code"
              className="text-center text-2xl tracking-[0.5em] font-mono"
            />

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold cursor-pointer"
            >
              {isLoading ? 'Verificando...' : (
                <>
                  Verificar <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setStep('credentials');
                resetTotp();
              }}
              disabled={isLoading}
              className="w-full border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              Volver al login
            </Button>
          </form>
        </div>
      </div>
    );
  }

  if (step === 'enrollment') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
        <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-8">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-lg" />
              <div className="relative bg-emerald-500/10 p-4 rounded-full">
                <Shield className="w-8 h-8 text-emerald-400" />
              </div>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-center text-white mb-2">Configurar 2FA</h1>
          <p className="text-center text-slate-400 mb-8 text-sm">
            Escanea el código QR con Google Authenticator o tu app preferida
          </p>

          {enrollmentQR && (
            <div className="flex justify-center mb-6">
              <div className="bg-white p-4 rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enrollmentQR}
                  alt="QR Code para configuración de TOTP"
                  className="w-48 h-48"
                />
              </div>
            </div>
          )}

          {enrollmentSecret && (
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 mb-6">
              <p className="text-xs text-slate-400 mb-1">Clave secreta (si no puedes escanear):</p>
              <p className="font-mono text-sm text-white break-all">{enrollmentSecret}</p>
            </div>
          )}

          <form onSubmit={handleTotpSubmit(handleVerifyEnrollment)} className="space-y-6">
            <Input
              {...registerTotp('code')}
              label="Código de verificación"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              error={totpErrors.code?.message}
              disabled={isLoading}
              className="text-center text-2xl tracking-[0.5em] font-mono"
            />

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold cursor-pointer"
            >
              {isLoading ? 'Verificando...' : (
                <>
                  Activar 2FA <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Default: credentials step
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
      <div className="w-full max-w-md">
        {/* Admin branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-violet-600 to-blue-600 rounded-2xl mb-4 shadow-lg shadow-violet-600/30">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">Panel de Administración</h1>
          <p className="text-slate-400 text-sm">LotoPetsPlay — Acceso seguro</p>
        </div>

        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-8">
          <form
            onSubmit={handleCredentialsSubmit(handleCredentials)}
            className="space-y-5"
          >
            <Input
              {...registerCredentials('email')}
              label="Email de administrador"
              type="email"
              placeholder="admin@lotopetsplay.com"
              error={credentialsErrors.email?.message}
              disabled={isLoading}
              autoComplete="email"
            />

            <PasswordInput
              {...registerCredentials('password')}
              label="Contraseña"
              placeholder="••••••••"
              error={credentialsErrors.password?.message}
              disabled={isLoading}
              autoComplete="current-password"
            />

            {/* Cloudflare Turnstile */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Verificación de seguridad</label>
              {TURNSTILE_SITEKEY ? (
                <Turnstile
                  siteKey={TURNSTILE_SITEKEY}
                  onSuccess={(token) => {
                    setCaptchaToken(token);
                    setCaptchaExpired(false);
                  }}
                  onExpire={() => setCaptchaExpired(true)}
                  onError={() => {
                    setCaptchaToken(null);
                    setCaptchaExpired(true);
                  }}
                  options={{ theme: 'dark' }}
                />
              ) : (
                <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-2 rounded-lg text-xs">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Captcha no configurado (agrega NEXT_PUBLIC_TURNSTILE_SITEKEY al .env)</span>
                </div>
              )}
              {captchaExpired && (
                <p className="text-xs text-red-400">El captcha expiró. Por favor, verifícate de nuevo.</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white font-semibold shadow-lg shadow-violet-600/20 cursor-pointer"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Verificando...
                </span>
              ) : (
                <>
                  Iniciar Sesión <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Security notice */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            Conexión segura · Verificación 2FA requerida
          </p>
        </div>
      </div>
    </div>
  );
}
