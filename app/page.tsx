'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store/auth-store'
import { StructuredData } from "@/presentation/components/seo/structured-data"
import { generateOrganizationSchema } from "@/lib/seo"
import { HeroSection, WinnersSection } from "@/presentation/components/home"
import Image from "next/image"

export default function Home() {
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAuthStore()

  useEffect(() => {
    // Si el usuario ya está autenticado, redirigir a /home
    if (!isLoading && isAuthenticated) {
      router.replace('/home')
    }
  }, [isAuthenticated, isLoading, router])

  const organizationSchema = generateOrganizationSchema()
  
  const gameSchema = {
    '@context': 'https://schema.org',
    '@type': 'Game',
    name: 'Loto Pets Play',
    description: 'Lotería de animales online estilo ruleta. Apuesta por tu animal favorito y gana premios en efectivo.',
    genre: 'Casino, Lotería',
    gamePlatform: 'Web, Mobile',
  }

  return (
    <>
      <StructuredData data={organizationSchema} />
      <StructuredData data={gameSchema} />
      
      <main className="min-h-screen relative overflow-hidden">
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
        
        {/* Contenedor principal */}
        <div className="flex items-center justify-center min-h-screen px-4 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16 w-full max-w-6xl">
            <HeroSection />
            <WinnersSection />
          </div>
        </div>
      </main>
    </>
  )
}