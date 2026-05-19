'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/validations/reset-password.schema'
import { resetPasswordUseCase } from '@/src/infrastructure/di/container'
import { showToast } from '@/lib/utils/toast'
import { supabase } from '@/src/infrastructure/config/supabase'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isValidToken, setIsValidToken] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  })

  // Verificar que existe el token en la URL y la sesión
  useEffect(() => {
    const checkRecoverySession = async () => {
      try {
        console.log('🔐 [RESET-PASSWORD] URL completa:', window.location.href)
        console.log('🔐 [RESET-PASSWORD] Hash:', window.location.hash)
        console.log('🔐 [RESET-PASSWORD] Verificando sesión de recuperación...')
        
        // Escuchar específicamente el evento PASSWORD_RECOVERY de Supabase
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: string, session: any) => {
          console.log('🔐 [RESET-PASSWORD] Auth event:', event)
          
          if (event === 'PASSWORD_RECOVERY') {
            console.log('✅ [RESET-PASSWORD] Evento PASSWORD_RECOVERY detectado')
            if (session) {
              console.log('👤 [RESET-PASSWORD] Usuario:', session.user.email)
              setIsValidToken(true)
            }
          }
        })
        
        // Esperar un poco para que Supabase procese el token del hash
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        // Verificar si ya tenemos una sesión válida (el token se procesó)
        const { data: { session }, error } = await supabase.auth.getSession()
        
        console.log('📦 [RESET-PASSWORD] Session:', session)
        console.log('📦 [RESET-PASSWORD] Error:', error)
        
        if (error) {
          console.error('❌ [RESET-PASSWORD] Error al obtener sesión:', error)
          showToast.error('Error al verificar sesión. Solicita un nuevo enlace.')
          setTimeout(() => {
            router.push('/')
          }, 3000)
          subscription.unsubscribe()
          return
        }

        // Si ya se detectó el token válido, no continuar
        if (isValidToken) {
          subscription.unsubscribe()
          return
        }

        if (!session) {
          console.error('❌ [RESET-PASSWORD] Sin sesión activa')
          showToast.error('Link inválido o expirado. Solicita un nuevo enlace de recuperación.')
          setTimeout(() => {
            router.push('/')
          }, 3000)
          subscription.unsubscribe()
          return
        }

        // Si hay sesión pero no vino del evento PASSWORD_RECOVERY,
        // verificar que el hash contenga tokens de recuperación
        const hash = window.location.hash
        if (hash && (hash.includes('type=recovery') || hash.includes('access_token'))) {
          console.log('✅ [RESET-PASSWORD] Sesión de recuperación válida (desde hash)')
          console.log('👤 [RESET-PASSWORD] Usuario:', session.user.email)
          setIsValidToken(true)
        } else if (session) {
          // Hay sesión pero puede que sea de recovery
          console.log('✅ [RESET-PASSWORD] Sesión existente, permitiendo cambio de contraseña')
          console.log('👤 [RESET-PASSWORD] Usuario:', session.user.email)
          setIsValidToken(true)
        }
        
        subscription.unsubscribe()
      } catch (error) {
        console.error('💥 [RESET-PASSWORD] Error inesperado:', error)
        showToast.error('Error al verificar sesión')
        setTimeout(() => {
          router.push('/')
        }, 3000)
      }
    }

    checkRecoverySession()
  }, [router, isValidToken])

  const onSubmit = async (data: ResetPasswordInput) => {
    setIsSubmitting(true)
    
    try {
      console.log('🔐 [RESET-PASSWORD] Actualizando contraseña...')
      
      const result = await resetPasswordUseCase.execute(data)
      
      if (result.error) {
        console.error('❌ [RESET-PASSWORD] Error:', result.error)
        showToast.authError(result.error)
        return
      }
      
      console.log('✅ [RESET-PASSWORD] Contraseña actualizada exitosamente')
      
      // Cerrar sesión para forzar nuevo login con la nueva contraseña
      await supabase.auth.signOut()
      
      showToast.success(
        'Contraseña actualizada',
        'Tu contraseña ha sido restablecida correctamente. Inicia sesión con tu nueva contraseña.'
      )
      
      // Redirigir al login después de 2 segundos
      setTimeout(() => {
        router.push('/')
      }, 2000)
      
    } catch (error) {
      console.error('💥 [RESET-PASSWORD] Error inesperado:', error)
      showToast.error('Ocurrió un error inesperado')
    } finally {
      setIsSubmitting(false)
    }
  }

  const password = watch('password')

  // Validación de requisitos de contraseña
  const passwordRequirements = [
    { label: 'Mínimo 8 caracteres', met: password?.length >= 8 },
    { label: 'Una mayúscula', met: /[A-Z]/.test(password || '') },
    { label: 'Una minúscula', met: /[a-z]/.test(password || '') },
    { label: 'Un número', met: /[0-9]/.test(password || '') },
    { label: 'Un carácter especial', met: /[^A-Za-z0-9]/.test(password || '') },
  ]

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
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Verificando enlace...
          </h2>
          <p className="text-gray-600 text-sm">
            Por favor espera un momento
          </p>
        </div>
      </main>
    )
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
            <span className="text-3xl">🔑</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Restablecer Contraseña
          </h1>
          <p className="text-gray-600">
            Crea una nueva contraseña segura para tu cuenta
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Nueva contraseña */}
          <div>
            <Label htmlFor="password" className="text-gray-700 font-medium">
              Nueva Contraseña
            </Label>
            <div className="relative mt-1">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Ingresa tu nueva contraseña"
                className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
                {...register('password')}
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
            )}
          </div>

          {/* Requisitos de contraseña */}
          {password && (
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Requisitos de contraseña:
              </p>
              <ul className="space-y-1">
                {passwordRequirements.map((req, index) => (
                  <li
                    key={index}
                    className={`text-sm flex items-center gap-2 ${
                      req.met ? 'text-green-600' : 'text-gray-500'
                    }`}
                  >
                    <span>{req.met ? '✅' : '⭕'}</span>
                    {req.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Confirmar contraseña */}
          <div>
            <Label htmlFor="confirmPassword" className="text-gray-700 font-medium">
              Confirmar Contraseña
            </Label>
            <div className="relative mt-1">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirma tu nueva contraseña"
                className={`pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                {...register('confirmPassword')}
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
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
              'Restablecer Contraseña'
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
            ← Volver al inicio
          </button>
        </div>
      </div>
    </main>
  )
}
