'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store/auth-store'
import Image from 'next/image'
import { Navbar } from '@/components/home'

export default function HomePage() {
  const { user, isLoading, isAuthenticated } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    
    // Si NO está autenticado, redirigir a landing
    if (!isLoading && !isAuthenticated) {
      router.replace('/')
    }
  }, [isLoading, isAuthenticated, router])

  // Mostrar loading mientras verifica sesión
  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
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
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Verificando sesión...</p>
        </div>
      </div>
    )
  }

  // Si no está autenticado, no mostrar nada (se redirige)
  if (!isAuthenticated) {
    return null
  }

  return (
      <div className="min-h-screen relative overflow-hidden">
        {/* Fondo con imagen */}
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
        
        {/* Navbar */}
        <Navbar />
        
        <div className="container mx-auto px-4 py-8">
          {/* Main Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Card: Mis Juegos */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-[#483E8C] rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🎲</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Mis Juegos</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Accede a todos tus juegos activos y historial de participaciones.
              </p>
              <button className="w-full px-4 py-2 bg-[#483E8C] text-white font-semibold rounded-lg hover:bg-[#1730C0] transition-colors">
                Ver Juegos
              </button>
            </div>

            {/* Card: Mis Tickets */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-[#1730C0] rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🎫</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Mis Tickets</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Revisa tus tickets comprados y verifica si has ganado.
              </p>
              <button className="w-full px-4 py-2 bg-[#1730C0] text-white font-semibold rounded-lg hover:bg-[#0052FF] transition-colors">
                Ver Tickets
              </button>
            </div>

            {/* Card: Mis Premios */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-[#0052FF] rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🏆</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Mis Premios</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Consulta tus premios ganados y cómo reclamarlos.
              </p>
              <button className="w-full px-4 py-2 bg-[#0052FF] text-white font-semibold rounded-lg hover:bg-[#1730C0] transition-colors">
                Ver Premios
              </button>
            </div>

            {/* Card: Sorteos Activos */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🎁</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Sorteos Activos</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Participa en los sorteos activos y aumenta tus chances de ganar.
              </p>
              <button className="w-full px-4 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 transition-colors">
                Ver Sorteos
              </button>
            </div>

            {/* Card: Mi Billetera */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">💰</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Mi Billetera</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Administra tu saldo y realiza recargas de forma segura.
              </p>
              <button className="w-full px-4 py-2 bg-yellow-500 text-white font-semibold rounded-lg hover:bg-yellow-600 transition-colors">
                Ver Billetera
              </button>
            </div>

            {/* Card: Configuración */}
            <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gray-500 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">⚙️</span>
                </div>
                <h2 className="text-xl font-bold text-[#483E8C]">Configuración</h2>
              </div>
              <p className="text-gray-600 mb-4">
                Personaliza tu cuenta y ajusta tus preferencias.
              </p>
              <button className="w-full px-4 py-2 bg-gray-500 text-white font-semibold rounded-lg hover:bg-gray-600 transition-colors">
                Configurar
              </button>
            </div>
          </div>

          {/* User Info */}
          {user && (
            <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-[#483E8C] mb-4">Información de Usuario</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Nombre Completo</p>
                  <p className="font-semibold text-gray-800">{user.firstName} {user.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-semibold text-gray-800">{user.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Teléfono</p>
                  <p className="font-semibold text-gray-800">{user.phoneNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Documento</p>
                  <p className="font-semibold text-gray-800">{user.documentType} {user.documentNumber}</p>
                </div>
              </div>
            </div>
          )}

          {/* Recent Activity */}
          <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-[#483E8C] mb-4">Actividad Reciente</h2>
            <div className="space-y-3">
              <div className="p-4 bg-gray-50 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🎯</span>
                  <div>
                    <p className="font-semibold text-gray-800">Nuevo sorteo disponible</p>
                    <p className="text-sm text-gray-500">Hace 2 horas</p>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📢</span>
                  <div>
                    <p className="font-semibold text-gray-800">¡Bienvenido a LotoPets Play!</p>
                    <p className="text-sm text-gray-500">Tu cuenta ha sido creada exitosamente</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  )
}
