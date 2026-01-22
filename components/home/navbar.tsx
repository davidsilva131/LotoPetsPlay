'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useAuthStore } from '@/lib/store/auth-store'
import { useRouter } from 'next/navigation'
import { showToast } from '@/lib/utils/toast'
import { supabase } from '@/src/infrastructure/config/supabase'
import { Button } from '@/components/ui/button'

export function Navbar() {
  const { user, logout } = useAuthStore()
  const router = useRouter()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  async function handleLogout() {
    // Prevenir múltiples clicks
    if (isLoggingOut) return
    
    setIsLoggingOut(true)
    try {
      // Primero actualizar el store local para respuesta inmediata en UI
      logout()
      
      // Luego cerrar sesión en Supabase
      const { error } = await supabase.auth.signOut()
      if (error) {
        console.error('Error al cerrar sesión en Supabase:', error)
      }
      
      showToast.success('Sesión cerrada', 'Has cerrado sesión correctamente')
      router.push('/')
    } catch (error) {
      console.error('Error en logout:', error)
      showToast.error('Error al cerrar sesión')
      setIsLoggingOut(false)
    }
  }

  const handleRecharge = () => {
    // TODO: Implementar funcionalidad de recarga
    showToast.info('Funcionalidad en desarrollo')
  }

  // Formatear saldo
  const balance = user?.balance || 0
  const formattedBalance = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 2,
  }).format(balance)

  return (
    <nav className="w-full shadow-lg relative z-50">
      <div className="container mx-auto px-2 sm:px-4 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20 lg:h-24 py-2">
          {/* Logo */}
          <div className="shrink-0">
            <Image
              src="/assets/LotoPetsPlay.svg"
              alt="Loto Pets Play"
              width={200}
              height={60}
              className="h-10 md:h-12 lg:h-16 w-auto"
              priority
            />
          </div>

          {/* User Info & Actions */}
          <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
            {/* Avatar con hover effect */}
            <div className="relative group">
              <div className="relative w-10 h-10 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full overflow-hidden border-2 md:border-3 border-white shadow-lg ring-2 ring-white/20 transition-all group-hover:ring-4 group-hover:ring-white/40">
                {user?.profileImage ? (
                  <Image
                    src={user.profileImage}
                    alt={user.firstName || 'Usuario'}
                    fill
                    className="object-cover transition-transform group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full bg-linear-to-br from-purple-500 via-pink-500 to-rose-500 flex items-center justify-center text-white font-bold text-base md:text-xl lg:text-2xl">
                    {user?.firstName?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
            </div>

            {/* User Info Card */}
            <div className="hidden sm:flex flex-col gap-1 md:gap-1.5 bg-white/10 backdrop-blur-sm px-2 md:px-3 lg:px-4 py-1.5 md:py-2 lg:py-2.5 rounded-lg md:rounded-xl border border-white/20 shadow-lg">
              <div className="flex items-center gap-1 md:gap-2">
                <span className="text-white font-bold text-xs md:text-sm lg:text-base uppercase tracking-wide">
                  {user?.firstName || 'Usuario'}
                </span>
                <button 
                  onClick={() => showToast.info('Funcionalidad en desarrollo')}
                  className="text-white/70 hover:text-white text-[10px] md:text-xs underline decoration-dotted underline-offset-2 transition-colors"
                  title="Editar perfil"
                >
                  ✏️
                </button>
              </div>
              
              <div className="flex items-baseline gap-1 md:gap-2">
                <span className="text-white/60 text-[8px] md:text-[10px] font-medium uppercase tracking-wider">Saldo:</span>
                <span className="text-white font-bold text-sm md:text-base lg:text-lg tabular-nums">
                  {formattedBalance}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-1 md:gap-2">
              {/* Recargar Button */}
              <button 
                onClick={handleRecharge}
                className="bg-linear-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold px-2 sm:px-3 md:px-4 lg:px-6 py-1 md:py-1.5 lg:py-2 rounded-md md:rounded-lg transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95 flex items-center gap-1 md:gap-2"
              >
                <svg className="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span className="text-[10px] sm:text-xs md:text-sm">RECARGAR</span>
              </button>

              {/* Cerrar Sesión Button */}
              <Button
                onClick={handleLogout}
                disabled={isLoggingOut}
                variant="outline"
                className="border border-white/80 md:border-2 bg-white/10 backdrop-blur-sm text-white hover:bg-white hover:text-red-600 font-bold px-2 sm:px-3 md:px-4 lg:px-6 py-1 md:py-1.5 lg:py-2 rounded-md md:rounded-lg transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2 disabled:opacity-50"
              >
                {isLoggingOut ? (
                  <>
                    <div className="w-3 h-3 md:w-4 md:h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span className="text-[10px] sm:text-xs md:text-sm">SALIENDO...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3 h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span className="text-[10px] sm:text-xs md:text-sm">SALIR</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
