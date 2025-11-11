'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { loginSchema, type LoginFormData } from '@/lib/validations/login.schema'
import type { LoginCredentials } from '@/src/domain/entities'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onLogin?: (credentials: LoginCredentials) => void | Promise<void>
  onOpenRegister?: () => void
}

export function LoginModal({ isOpen, onClose, onLogin, onOpenRegister }: LoginModalProps) {
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true)
      
      const credentials: LoginCredentials = {
        emailOrUsername: data.emailOrUsername,
        password: data.password,
      }

      await onLogin?.(credentials)
      
      reset()
      onClose()
    } catch (error) {
      console.error('Error al iniciar sesión:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open && !isLoading) {
      reset()
      onClose()
    }
  }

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

            <Input
              {...register('password')}
              label="Contraseña"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              disabled={isLoading}
              autoComplete="current-password"
            />

            <div className="text-right">
              <button
                type="button"
                className="text-sm font-semibold hover:underline transition-colors duration-200"
                style={{ color: '#1730C0' }}
                disabled={isLoading}
                onClick={() => {
                  // TODO: Implementar recuperación de contraseña
                  console.log('Recuperar contraseña')
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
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
                e.currentTarget.style.backgroundColor = '#1730C0'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#483E8C'
              }}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Iniciando...
                </span>
              ) : (
                'Iniciar Sesión'
              )}
            </Button>
          </DialogFooter>

          <div className="text-center pt-6 mt-6 border-t">
            <p className="text-sm text-muted-foreground">
              ¿No tienes una cuenta?{' '}
              <button
                type="button"
                className="font-bold hover:underline transition-colors duration-200"
                style={{ color: '#483E8C' }}
                disabled={isLoading}
                onClick={() => {
                  onClose()
                  onOpenRegister?.()
                }}
              >
                Regístrate aquí
              </button>
            </p>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
