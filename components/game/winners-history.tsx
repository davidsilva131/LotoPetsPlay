'use client'

import { forwardRef, useImperativeHandle } from 'react'
import { useWinnersHistory, type WinnerRecord } from '@/lib/hooks/use-winners-history'

interface WinnersHistoryProps {
  limit?: number
}

export interface WinnersHistoryRef {
  addPendingWinner: () => void
}

export const WinnersHistory = forwardRef<WinnersHistoryRef, WinnersHistoryProps>(
  function WinnersHistory({ limit = 10 }, ref) {
    const { winners, isLoading, addPendingWinner } = useWinnersHistory(limit)

    // Exponer la función addPendingWinner al componente padre
    useImperativeHandle(ref, () => ({
      addPendingWinner
    }), [addPendingWinner])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="flex items-center gap-2 text-gray-400">
          <div className="animate-spin h-4 w-4 border-2 border-pink-500 border-t-transparent rounded-full" />
          <span className="text-sm">Cargando historial...</span>
        </div>
      </div>
    )
  }

  if (winners.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-400 text-sm">No hay resultados anteriores</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Título */}
      <div className="text-center mb-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider flex items-center justify-center gap-2">
          <span className="text-yellow-500">🏆</span>
          Últimos Ganadores
          <span className="text-yellow-500">🏆</span>
        </h3>
      </div>

      {/* Lista horizontal con scroll */}
      <div className="relative">
        {/* Gradientes para indicar scroll */}
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-linear-to-r from-purple-900/80 to-transparent pointer-events-none z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-linear-to-l from-purple-900/80 to-transparent pointer-events-none z-10" />

        {/* Contenedor con scroll horizontal */}
        <div className="overflow-x-auto scrollbar-hide py-2 px-4">
          <div className="flex gap-3 min-w-max">
            {winners.map((winner, index) => (
              <WinnerCard 
                key={winner.id} 
                winner={winner} 
                isLatest={index === 0}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
})

interface WinnerCardProps {
  winner: WinnerRecord
  isLatest?: boolean
}

function WinnerCard({ winner, isLatest = false }: WinnerCardProps) {
  return (
    <div 
      className={`
        relative flex flex-col items-center p-3 rounded-xl
        transition-all duration-300 hover:scale-105 cursor-default
        ${isLatest 
          ? 'bg-linear-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/50 shadow-lg shadow-yellow-500/20' 
          : 'bg-white/5 border border-white/10 hover:border-pink-500/30'
        }
      `}
    >
      {/* Badge de último */}
      {isLatest && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-yellow-500 text-black text-[10px] font-bold rounded-full">
          ÚLTIMO
        </div>
      )}

      {/* Emoji del animal */}
      <div className={`text-3xl ${isLatest ? 'animate-bounce-slow' : ''}`}>
        {winner.animal.icon}
      </div>

      {/* Número */}
      <div className={`text-lg font-bold mt-1 ${isLatest ? 'text-yellow-400' : 'text-white'}`}>
        #{winner.winning_number}
      </div>

      {/* Nombre del animal */}
      <div className="text-xs text-gray-400 truncate max-w-20">
        {winner.animal.name}
      </div>
    </div>
  )
}
