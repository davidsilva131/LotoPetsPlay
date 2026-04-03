'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { LoginModal } from "./login-modal"
import { RegisterModal } from "./register-modal"
import { ForgotPasswordModal } from "./forgot-password-modal"
import type { LoginCredentials, RegisterData, PasswordResetRequest } from '@/src/domain/entities'
import { registerUserUseCase, loginUserUseCase, requestPasswordResetUseCase } from '@/src/infrastructure/di/container'
import { showToast } from '@/lib/utils/toast'
import { useAuthStore } from '@/lib/store/auth-store'
import { supabase } from '@/src/infrastructure/config/supabase'

export function AuthButtons() {
  console.log('🎯 [AUTH-BUTTONS] Componente montado - VERSION NUEVA CON ZUSTAND')
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false)
  const { user, isAuthenticated, logout } = useAuthStore()
  const router = useRouter()

  const handleLogin = async (credentials: LoginCredentials) => {
    console.log('🔐 [AUTH-BUTTONS] Iniciando handleLogin...')
    const result = await loginUserUseCase.execute(credentials)
    
    console.log('📦 [AUTH-BUTTONS] Resultado de loginUserUseCase:', result)
    
    if (result.error) {
      console.error('❌ [AUTH-BUTTONS] Error en login:', result.error)
      // Mostrar toast específico según el error
      if (result.error.includes('Email not confirmed') || result.error.includes('confirmar tu email')) {
        showToast.emailNotConfirmed()
      } else if (result.error.includes('Invalid login credentials') || result.error.includes('Credenciales inválidas')) {
        showToast.authError('Credenciales inválidas. Verifica tu email y contraseña.')
      } else {
        showToast.authError(result.error)
      }
      throw new Error(result.error)
    }
    
    console.log('✅ [AUTH-BUTTONS] Usuario autenticado:', result.user)
    
    // Guardar usuario en el store de Zustand PRIMERO
    if (result.user) {
      console.log('💾 [AUTH-BUTTONS] Guardando usuario en Zustand store...')
      const { setUser } = useAuthStore.getState()
      setUser(result.user)
      console.log('✅ [AUTH-BUTTONS] Usuario guardado en store')
      
      // Verificar que se guardó correctamente
      const state = useAuthStore.getState()
      console.log('🔍 [AUTH-BUTTONS] Estado después de guardar:', {
        isAuthenticated: state.isAuthenticated,
        user: state.user?.email
      })
      // Crear perfil si no existe
      try {
        const { id, email, firstName, lastName, phoneNumber, documentType, documentNumber, username, avatar_url } = result.user;
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', id)
          .single();

        if (!existingProfile) {
          await supabase.from('profiles').insert([{
            id,
            email,
            first_name: firstName || '',
            last_name: lastName || '',
            phone_number: phoneNumber || '',
            document_type: documentType || '',
            document_number: documentNumber || '',
            username: username || '',
            avatar_url: avatar_url || '',
            is_online: true,
            balance: 0
          }]);
          console.log('✅ Perfil creado en Supabase');
        }
      } catch (error) {
        console.error('❌ Error creando perfil:', error instanceof Error ? error.message : error);
      }
    }
    
    showToast.loginSuccess(result.user?.firstName || 'Usuario')
    
    // Cerrar el modal
    setIsLoginModalOpen(false)
    
    console.log('🔄 [AUTH-BUTTONS] Modal cerrado')
    console.log('➡️ [AUTH-BUTTONS] Redirigiendo a /home')
    
    // Pequeño delay para asegurar que el DOM se actualice
    setTimeout(() => {
      console.log('🚀 [AUTH-BUTTONS] Ejecutando router.replace("/home")')
      router.replace('/home')
    }, 100)
    
    return result
  }

  const handleRegister = async (data: RegisterData) => {
    console.log('🚀 [AUTH-BUTTONS] Iniciando registro con datos:', data)
    
    try {
      console.log('📞 [AUTH-BUTTONS] Llamando a registerUserUseCase.execute()')
      const result = await registerUserUseCase.execute(data)
      
      console.log('📦 [AUTH-BUTTONS] Respuesta recibida:', result)
      
      if (result.error) {
        // Traducir errores comunes
        let errorMessage = result.error
        if (result.error.includes('already registered') || result.error.includes('already exists')) {
          errorMessage = 'Este email o número de documento ya está registrado.'
        } else if (result.error.includes('Password')) {
          errorMessage = 'La contraseña debe tener al menos 8 caracteres.'
        } else if (result.error.includes('User already registered')) {
          errorMessage = 'Este correo electrónico ya está registrado.'
        }
        
        console.error('❌ [AUTH-BUTTONS] Error en el registro:', errorMessage)
        showToast.authError(errorMessage)
        throw new Error(result.error)
      }
      
      console.log('✅ [AUTH-BUTTONS] Usuario registrado exitosamente:', result.user)
      
      // Guardar usuario en el store de Zustand
      if (result.user) {
        console.log('💾 [AUTH-BUTTONS] Guardando usuario en Zustand store...')
        const { setUser } = useAuthStore.getState()
        setUser(result.user)
        console.log('✅ [AUTH-BUTTONS] Usuario guardado en store')
      }
      
      showToast.registerSuccess(result.user?.firstName || 'Usuario')
      
      // Cerrar el modal
      setIsRegisterModalOpen(false)
      
      console.log('🔄 [AUTH-BUTTONS] Modal cerrado, redirigiendo a /home')
      
      // Pequeño delay para asegurar que el DOM se actualice
      setTimeout(() => {
        console.log('🚀 [AUTH-BUTTONS] Ejecutando router.replace("/home")')
        router.replace('/home')
      }, 100)
      
      return result
    } catch (error) {
      console.error('💥 [AUTH-BUTTONS] Error capturado en registro:', error)
      throw error
    }
  }

  const handleLogout = () => {
    logout()
    showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente')
    window.location.href = '/'
  }

  const handleForgotPassword = async (data: PasswordResetRequest) => {
    console.log('📧 [AUTH-BUTTONS] Solicitando reset de contraseña...')
    
    const result = await requestPasswordResetUseCase.execute(data)
    
    if (result.error) {
      console.error('❌ [AUTH-BUTTONS] Error al solicitar reset:', result.error)
      showToast.authError(result.error)
      throw new Error(result.error)
    }
    
    console.log('✅ [AUTH-BUTTONS] Email de recuperación enviado')
    showToast.success(
      'Email enviado',
      'Revisa tu bandeja de entrada para restablecer tu contraseña'
    )
  }

  const openLoginModal = () => {
    setIsRegisterModalOpen(false)
    setIsForgotPasswordModalOpen(false)
    setIsLoginModalOpen(true)
  }

  const openRegisterModal = () => {
    setIsLoginModalOpen(false)
    setIsForgotPasswordModalOpen(false)
    setIsRegisterModalOpen(true)
  }

  const openForgotPasswordModal = () => {
    setIsLoginModalOpen(false)
    setIsRegisterModalOpen(false)
    setIsForgotPasswordModalOpen(true)
  }

  return (
    <>
      {isAuthenticated ? (
        <nav className="flex gap-4 mb-6 items-center">
          <div className="text-white font-semibold">
            Hola, {user?.firstName || 'Usuario'}
          </div>
          <Button 
            className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide cursor-pointer"
            onClick={handleLogout}
          >
            CERRAR SESIÓN
          </Button>
        </nav>
      ) : (
        <nav className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Button 
            variant="outline" 
            className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide w-full sm:w-auto sm:min-w-48"
            onClick={() => setIsLoginModalOpen(true)}
          >
            INICIO DE SESIÓN
          </Button>
          <Button 
            className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 w-full sm:w-auto sm:min-w-48"
            onClick={() => setIsRegisterModalOpen(true)}
          >
            REGÍSTRATE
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
    </>
  )
}
