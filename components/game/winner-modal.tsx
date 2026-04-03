'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Animal } from '@/lib/data/animals'

interface WinnerModalProps {
  isOpen: boolean
  onClose: () => void
  winningAnimal: Animal | null
  roundNumber?: number
}

export function WinnerModal({ isOpen, onClose, winningAnimal, roundNumber }: WinnerModalProps) {
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (isOpen && winningAnimal) {
      setShowConfetti(true)
      // Auto cerrar después de 8 segundos
      const timer = setTimeout(() => {
        onClose()
      }, 8000)
      return () => clearTimeout(timer)
    }
  }, [isOpen, winningAnimal, onClose])

  if (!winningAnimal) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-linear-to-br from-purple-900 via-purple-800 to-pink-900 border-2 border-yellow-500/50 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl text-yellow-400 font-bold">
            🎉 ¡Resultado de la Ronda{roundNumber ? ` #${roundNumber}` : ''}! 🎉
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-6">
          {/* Confetti effect */}
          {showConfetti && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="absolute animate-confetti"
                  style={{
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 2}s`,
                    animationDuration: `${2 + Math.random() * 2}s`
                  }}
                >
                  {['🎊', '🎉', '✨', '⭐', '🌟'][Math.floor(Math.random() * 5)]}
                </div>
              ))}
            </div>
          )}

          {/* Animal ganador */}
          <div className="relative">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-yellow-500/30 rounded-full blur-3xl animate-pulse" />
            
            {/* Animal icon */}
            <div className="relative w-40 h-40 animate-bounce-slow">
              <Image
                src={encodeURI(winningAnimal.image)}
                alt={winningAnimal.name}
                fill
                className="object-contain"
                sizes="160px"
              />
            </div>
          </div>

          {/* Número y nombre */}
          <div className="mt-6 text-center">
            <div className="flex items-center justify-center gap-3">
              <span className="text-5xl font-bold text-yellow-400 drop-shadow-lg">
                #{winningAnimal.number}
              </span>
            </div>
            <h2 className="text-3xl font-bold text-white mt-2 drop-shadow-lg">
              {winningAnimal.name}
            </h2>
          </div>

          {/* Mensaje */}
          <div className="mt-6 text-center">
            <p className="text-gray-300 text-sm">
              ¡La próxima ronda comenzará pronto!
            </p>
          </div>

          {/* Botón cerrar */}
          <button
            onClick={onClose}
            className="mt-6 px-8 py-2 bg-linear-to-r from-yellow-500 to-orange-500 text-black font-bold rounded-full hover:from-yellow-400 hover:to-orange-400 transition-all transform hover:scale-105"
          >
            Continuar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
