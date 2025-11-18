'use client'

import { useState } from 'react'
import { Button } from "@/components/ui/button"
import { LoginModal } from "./login-modal"
import { RegisterModal } from "./register-modal"
import type { LoginCredentials, RegisterData } from '@/src/domain/entities'
import { registerUserUseCase, loginUserUseCase } from '@/src/infrastructure/di/container'
import { showToast } from '@/lib/utils/toast'

export function AuthButtons() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      const result = await loginUserUseCase.execute(credentials)
      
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
      
      console.log('Usuario autenticado:', result.user)
      showToast.loginSuccess(result.user?.firstName || 'Usuario')
      setIsLoginModalOpen(false)
    } catch (error) {
      console.error('Error en login:', error)
    }
  }

  const handleRegister = async (data: RegisterData) => {
    console.log('🚀 Iniciando registro con datos:', data)
    
    try {
      console.log('📞 Llamando a registerUserUseCase.execute()')
      const result = await registerUserUseCase.execute(data)
      
      console.log('📦 Respuesta recibida:', result)
      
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
        
        console.error('❌ Error en el registro:', errorMessage)
        showToast.authError(errorMessage)
        throw new Error(result.error)
      }
      
      console.log('✅ Usuario registrado exitosamente:', result.user)
      showToast.registerSuccess(result.user?.firstName || 'Usuario')
      setIsRegisterModalOpen(false)
    } catch (error) {
      console.error('💥 Error capturado en registro:', error)
    }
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
      <nav className="flex gap-4 mb-6">
        <Button 
          variant="outline" 
          className="cursor-pointer bg-transparent border-2 border-white text-white hover:bg-white hover:text-black px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide min-w-60"
          onClick={() => setIsLoginModalOpen(true)}
        >
          INICIO DE SESIÓN
        </Button>
        <Button 
          className="bg-[#0052FF] hover:bg-white hover:text-[#0052FF] text-white border-2 border-white px-8 py-3 text-sm font-bold rounded-lg transition-all uppercase tracking-wide hover:scale-105 min-w-60 cursor-pointer"
          onClick={() => setIsRegisterModalOpen(true)}
        >
          REGÍSTRATE
        </Button>
      </nav>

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
