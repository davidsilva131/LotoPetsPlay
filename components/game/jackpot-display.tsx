'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

interface JackpotDisplayProps {
  amount?: number
  currency?: string
}

export function JackpotDisplay({ 
  amount = 150000.00, 
  currency = 'USD' 
}: JackpotDisplayProps) {
  const [displayAmount, setDisplayAmount] = useState(amount)

  // Animación del contador
  useEffect(() => {
    const interval = setInterval(() => {
      setDisplayAmount(prev => prev + Math.random() * 100)
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  }

  return (
    <div className="fixed top-28 right-3 md:top-32 md:right-6 z-30 animate-bounce-slow pointer-events-none">
      <div className="pointer-events-auto">
      <div className="relative">
        {/* Fondo con gradiente y brillo */}
        <div className="bg-linear-to-br from-yellow-400 via-yellow-500 to-yellow-600 rounded-xl md:rounded-2xl shadow-2xl border-2 md:border-4 border-yellow-300 p-3 md:p-6 min-w-[180px] md:min-w-[280px] relative overflow-hidden">
          {/* Efecto de brillo animado */}
          <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
          
          {/* Contenido */}
          <div className="relative z-10 text-center">
            <div className="flex items-center justify-center gap-1 md:gap-2 mb-1 md:mb-2">
              <div className="w-8 h-8 md:w-16 md:h-16 relative shrink-0">
                <Image 
                  src="/assets/LotoPetsPlay.svg" 
                  alt="" 
                  width={64}
                  height={64}
                  className="drop-shadow-lg w-full h-full object-contain"
                />
              </div>
              <h3 className="text-lg md:text-2xl font-black text-red-600 drop-shadow-md uppercase tracking-wide">
                Jackpot
              </h3>
            </div>
            
            <div className="bg-linear-to-b from-red-600 to-red-700 rounded-lg md:rounded-xl p-2 md:p-4 shadow-inner">
              <p className="text-xl md:text-4xl font-black text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight animate-pulse">
                {formatCurrency(displayAmount)}
              </p>
            </div>
            
            <div className="mt-1.5 md:mt-3 flex items-center justify-center gap-1 md:gap-2">
              <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/50" />
              <p className="text-[10px] md:text-sm font-bold text-red-700 drop-shadow">
                ¡En vivo ahora!
              </p>
            </div>
          </div>

          {/* Decoración de estrellas */}
          <div className="absolute top-2 left-2 text-yellow-200 animate-spin-slow">
            ⭐
          </div>
          <div className="absolute top-2 right-2 text-yellow-200 animate-spin-slow" style={{ animationDelay: '1s' }}>
            ⭐
          </div>
          <div className="absolute bottom-2 left-2 text-yellow-200 animate-spin-slow" style={{ animationDelay: '2s' }}>
            ⭐
          </div>
          <div className="absolute bottom-2 right-2 text-yellow-200 animate-spin-slow" style={{ animationDelay: '1.5s' }}>
            ⭐
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
