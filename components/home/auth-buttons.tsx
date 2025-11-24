'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { LoginModal } from "./login-modal"
import { RegisterModal } from "./register-modal"
import type { LoginCredentials, RegisterData } from '@/src/domain/entities'
import { registerUserUseCase, loginUserUseCase } from '@/src/infrastructure/di/container'
import { showToast } from '@/lib/utils/toast'
import { useAuthStore } from '@/lib/store/auth-store'

export function AuthButtons() {
  console.log('🎯 [AUTH-BUTTONS] Componente montado - VERSION NUEVA CON ZUSTAND')
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const { user, isAuthenticated, logout } = useAuthStore()
  const router = useRouter()

  const handleLogin = async (credentials: LoginCredentials) => {
    console.log('🔐 [AUTH-BUTTONS] Iniciando handleLogin...')
    const result = await loginUserUseCase.execute(credentials)
    
    console.log('📦 [AUTH-BUTTONS] Resultado de loginUserUseCase:', result)
    
    if (result.error) {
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
        
    // Guardar usuario en el store de Zustand PRIMERO
    if (result.user) {
      const { setUser } = useAuthStore.getState()
      setUser(result.user)
      
      // Verificar que se guardó correctamente
      const state = useAuthStore.getState()
      
    }
    
    showToast.loginSuccess(result.user?.firstName || 'Usuario')
    
    // Cerrar el modal
    setIsLoginModalOpen(false)
    
    // Pequeño delay para asegurar que el DOM se actualice
    setTimeout(() => {
      router.replace('/home')
    }, 100)
    
    return result
  }

  const handleRegister = async (data: RegisterData) => {
    
    try {
      const result = await registerUserUseCase.execute(data)
            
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
        showToast.authError(errorMessage)
        throw new Error(result.error)
      }
            
      // Guardar usuario en el store de Zustand
      if (result.user) {
        const { setUser } = useAuthStore.getState()
        setUser(result.user)
      }
      
      showToast.registerSuccess(result.user?.firstName || 'Usuario')
      
      // Cerrar el modal
      setIsRegisterModalOpen(false)
      
      // Pequeño delay para asegurar que el DOM se actualice
      setTimeout(() => {
        router.replace('/home')
      }, 100)
      
      return result
    } catch (error) {
      throw error
    }
  }

  const handleLogout = () => {
    logout()
    showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente')
    window.location.href = '/'
  }

  const openLoginModal = () => {
    setIsRegisterModalOpen(false)
    setIsLoginModalOpen(true)
  }

  const openRegisterModal = () => {
    setIsLoginModalOpen(false)
    setIsRegisterModalOpen(true)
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
        <nav className="flex gap-4 mb-6">
          <Button 
            variant="outline" 
            className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide min-w-60"
            onClick={() => setIsLoginModalOpen(true)}
          >
            INICIO DE SESIÓN
          </Button>
          <Button 
            className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 min-w-60"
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
      />

      <RegisterModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegister={handleRegister}
        onOpenLogin={openLoginModal}
      />
    </>
  )
}
