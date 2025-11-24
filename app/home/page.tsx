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

        {/* Advertencia +18 */}
        <div className="flex items-center justify-center py-3">
          <div className="flex items-center gap-3 px-6">
            <Image 
              src="/assets/+18.svg" 
              alt="Mayores de 18 años"
              width={40}
              height={40}
              className="w-10 h-10"
            />
            <p className="text-white text-sm font-semibold">
              Al acceder a este sitio, confirmas tener más de 18 años.
            </p>
          </div>
        </div>
        
        
      </div>
  )
}
