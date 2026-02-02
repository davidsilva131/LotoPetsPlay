'use client'

import { useEffect, useState } from 'react'

interface CountdownTimerProps {
  timeRemaining: number // en segundos
  status: string
  roundNumber?: number
}

export function CountdownTimer({ timeRemaining, status, roundNumber }: CountdownTimerProps) {
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    setIsUrgent(timeRemaining <= 30 && timeRemaining > 0)
  }, [timeRemaining])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getStatusText = (): string => {
    switch (status) {
      case 'active':
      case 'betting':
        return 'Apuestas abiertas'
      case 'spinning':
        return '¡Girando!'
      case 'finished':
      case 'completed':
        return 'Ronda finalizada'
      case 'pending':
        return 'Preparando ronda...'
      default:
        return 'Esperando...'
    }
  }

  const getStatusColor = (): string => {
    switch (status) {
      case 'active':
      case 'betting':
        return isUrgent ? 'text-red-400' : 'text-green-400'
      case 'spinning':
        return 'text-yellow-400'
      case 'finished':
      case 'completed':
        return 'text-purple-400'
      default:
        return 'text-gray-400'
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Timer principal */}
      <div className="relative">
        <div 
          className={`
            text-5xl md:text-6xl font-bold font-mono tracking-wider
            ${isUrgent && (status === 'betting' || status === 'active') ? 'animate-pulse text-red-500' : 'text-white'}
            ${status === 'spinning' ? 'animate-bounce text-yellow-400' : ''}
          `}
        >
          {status === 'spinning' ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin">🎰</span>
              <span>GIRANDO</span>
              <span className="animate-spin">🎰</span>
            </span>
          ) : (status === 'completed' || status === 'finished') ? (
            <span>RESULTADO</span>
          ) : (
            formatTime(timeRemaining)
          )}
        </div>

        {/* Efecto de brillo para urgencia */}
        {isUrgent && status === 'betting' && (
          <div className="absolute inset-0 bg-red-500/20 rounded-lg blur-xl animate-pulse -z-10" />
        )}
      </div>

      {/* Estado del juego */}
      <div className={`text-sm font-medium ${getStatusColor()}`}>
        {getStatusText()}
      </div>

      {/* Barra de progreso (solo si está en betting) */}
      {status === 'betting' && timeRemaining > 0 && (
        <div className="w-full max-w-xs mt-2">
          <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ease-linear rounded-full ${
                isUrgent 
                  ? 'bg-gradient-to-r from-red-500 to-orange-500' 
                  : 'bg-gradient-to-r from-green-500 to-emerald-400'
              }`}
              style={{ 
                width: `${Math.min(100, (timeRemaining / 300) * 100)}%` // 300 = 5 minutos
              }}
            />
          </div>
        </div>
      )}

      {/* Mensaje de urgencia */}
      {isUrgent && status === 'betting' && (
        <div className="mt-2 px-4 py-1 bg-red-500/20 border border-red-500/50 rounded-full">
          <span className="text-red-400 text-xs font-semibold animate-pulse">
            ¡Últimos segundos para apostar!
          </span>
        </div>
      )}
    </div>
  )
}
